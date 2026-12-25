package me.heyner.stashless.inventory

import java.math.BigDecimal
import java.util.UUID
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.application.dto.MovementPageDto
import me.heyner.stashless.inventory.domain.Inventory
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.security.test.context.support.WithMockUser
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import tools.jackson.databind.ObjectMapper

/** Inventories saved with their items in one request, and the stock rule they report. */
@SpringBootTest
@AutoConfigureMockMvc
class InventoryIntegrationTests {
  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var objectMapper: ObjectMapper
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var userRepository: UserRepository
  @Autowired lateinit var userService: UserService

  /** SKU ids of the test user's T-shirt: S and M. */
  private lateinit var small: String
  private lateinit var medium: String

  @BeforeEach
  fun setup() {
    movementRepository.deleteAll()
    inventoryRepository.deleteAll()
    skuRepository.deleteAll()
    optionRepository.deleteAll()
    productRepository.deleteAll()
    userRepository.deleteAll()
    listOf("test", "other").forEach { name ->
      userService.signUp(
        RegisterUserDto().apply {
          email = "$name@test.com"
          username = name
          password = "teeeST@1"
          matchingPassword = "teeeST@1"
        }
      )
    }
  }

  private fun createShirt() {
    val skus =
      objectMapper
        .readTree(
          body(
            json(
              post("/users/test/products"),
              """{"name":"T-shirt","brand":"Acme","description":"",
                "options":[{"name":"Size","values":["S","M"]}],
                "skus":[{"name":"TSHIRT-S","costPrice":2,"options":{"Size":"S"}},
                        {"name":"TSHIRT-M","costPrice":2,"options":{"Size":"M"}}]}""",
            )
          )
        )["skus"]
    small = skus.first { it["name"].asText() == "TSHIRT-S" }["id"].asText()
    medium = skus.first { it["name"].asText() == "TSHIRT-M" }["id"].asText()
  }

  private fun createInventory(name: String, items: String): String =
    objectMapper
      .readTree(body(json(post("/users/test/inventory"), """{"name":"$name","items":$items}""")))[
        "id"]
      .asText()

  private fun saveInventory(id: String, name: String, items: String?): ResultActions =
    mvc.perform(
      json(
        put("/users/test/inventory/$id"),
        """{"name":"$name"${items?.let { ""","items":$it""" }.orEmpty()}}""",
      )
    )

  @Test
  @WithMockUser(username = "test")
  fun `an inventory is created with its items and reports each item's status`() {
    createShirt()
    val id =
      createInventory(
        "Shop",
        """[{"skuId":"$small","quantity":0,"reorderPoint":5},
          {"skuId":"$medium","quantity":5,"reorderPoint":5}]""",
      )

    mvc
      .perform(get("/users/test/inventory/$id"))
      .andExpect(jsonPath("$.items[?(@.name == 'TSHIRT-S')].status").value("OUT"))
      .andExpect(jsonPath("$.items[?(@.name == 'TSHIRT-M')].status").value("LOW"))
      .andExpect(jsonPath("$.items[?(@.name == 'TSHIRT-M')].options.Size").value("M"))
    saveInventory(id, "Shop", """[{"skuId":"$medium","quantity":6,"reorderPoint":5}]""")
      .andExpect(jsonPath("$.items[0].status").value("OK"))
    saveInventory(id, "Shop", """[{"skuId":"$medium","quantity":1}]""")
      .andExpect(jsonPath("$.items[0].status").value("OK")) // no reorder point: never low
    mvc
      .perform(get("/users/test/inventory"))
      .andExpect(jsonPath("$[0].itemCount").value(1))
      .andExpect(jsonPath("$[0].onHand").value(1))
      .andExpect(jsonPath("$[0].outOfStock").value(0))
  }

  @Test
  @WithMockUser(username = "test")
  fun `saving the items records each change as a movement`() {
    createShirt()
    val id = createInventory("Shop", """[{"skuId":"$small","quantity":99}]""")

    saveInventory(id, "Shop", """[{"skuId":"$small","quantity":5}]""")
    saveInventory(id, "Shop", """[{"skuId":"$small","quantity":5},{"skuId":"$medium"}]""")
    saveInventory(id, "Shop", """[{"skuId":"$medium","quantity":2}]""")

    assertEquals(
      listOf(
        Triple(MovementReason.REMOVED, -5, 0),
        Triple(MovementReason.ADJUSTED, 2, 2),
        Triple(MovementReason.ADJUSTED, -94, 5),
        Triple(MovementReason.RECEIVED, 99, 99),
      ),
      movements(id)
        .items
        .map { Triple(it.reason, it.change, it.quantityAfter) }
        .sortedBy {
          it.first != MovementReason.REMOVED
        },
    )
    assertTrue(movements(id).items.all { it.createdBy == "test" })
  }

  @Test
  @WithMockUser(username = "test")
  fun `items of one SKU in two inventories keep their own quantity and reorder point`() {
    createShirt()
    val warehouse =
      createInventory("Warehouse", """[{"skuId":"$small","quantity":40,"reorderPoint":30}]""")
    val shop = createInventory("Shop A", """[{"skuId":"$small","quantity":6,"reorderPoint":5}]""")
    mvc.perform(get("/users/test/products")).andExpect(jsonPath("$[0].onHand").value(46))

    saveInventory(shop, "Shop A", "[]").andExpect(status().isOk())

    mvc
      .perform(get("/users/test/inventory/$warehouse"))
      .andExpect(jsonPath("$.items[0].quantity").value(40))
      .andExpect(jsonPath("$.items[0].reorderPoint").value(30))
      .andExpect(jsonPath("$.items[0].status").value("OK"))
    assertTrue(skuRepository.existsById(UUID.fromString(small)))
  }

  @Test
  @WithMockUser(username = "test")
  fun `a save that fails changes nothing`() {
    createShirt()
    val id = createInventory("Shop", """[{"skuId":"$small","quantity":3}]""")

    saveInventory(
        id,
        "Renamed",
        """[{"skuId":"$small","quantity":9},{"skuId":"${UUID.randomUUID()}","quantity":1}]""",
      )
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.detail").value("SKU not found."))

    mvc
      .perform(get("/users/test/inventory/$id"))
      .andExpect(jsonPath("$.name").value("Shop"))
      .andExpect(jsonPath("$.items[0].quantity").value(3))
    assertEquals(1, movements(id).items.size)
  }

  @Test
  @WithMockUser(username = "test")
  fun `a save without items keeps them`() {
    createShirt()
    val id = createInventory("Shop", """[{"skuId":"$small","quantity":3}]""")

    saveInventory(id, "Front shop", null)
      .andExpect(jsonPath("$.name").value("Front shop"))
      .andExpect(jsonPath("$.items[0].quantity").value(3))
  }

  @Test
  @WithMockUser(username = "test")
  fun `invalid items are rejected in the requested language`() {
    createShirt()
    mvc
      .perform(
        json(
          post("/users/test/inventory"),
          """{"name":"Shop","items":[{"skuId":"$small","reorderPoint":-1}]}""",
        )
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.detail").value("The reorder point can’t be negative."))
    mvc
      .perform(
        json(post("/users/test/inventory"), """{"name": "ab"}""").header("Accept-Language", "es")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.detail").value("El nombre debe tener al menos 4 caracteres."))
    mvc
      .perform(
        get("/users/test/inventory/${UUID.randomUUID()}")
          .header("Accept-Language", "fr-FR,fr;q=0.9")
      )
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.detail").value("Inventaire introuvable."))
    assertEquals(0, inventoryRepository.count())
  }

  @Test
  @WithMockUser(username = "test")
  fun `deleting an inventory deletes its history and keeps its SKUs`() {
    createShirt()
    val id = createInventory("Shop", """[{"skuId":"$small","quantity":3}]""")

    mvc.perform(delete("/users/test/inventory/$id")).andExpect(status().isNoContent())

    assertEquals(0, movementRepository.count())
    assertEquals(2, skuRepository.count())
  }

  @Test
  @WithMockUser(username = "test")
  fun `history is paged and filtered by item`() {
    createShirt()
    val id =
      createInventory(
        "Shop",
        """[{"skuId":"$small","quantity":3},{"skuId":"$medium","quantity":4}]""",
      )

    val onePerPage = movements(id, "?size=1&page=1")
    assertEquals(1, onePerPage.items.size)
    assertEquals(2, onePerPage.totalPages)
    assertEquals(
      listOf(UUID.fromString(small)),
      movements(id, "?sku=$small").items.map { it.skuId },
    )
  }

  @Test
  @WithMockUser(username = "other")
  fun `another user's inventories are out of reach`() {
    val inventory = inventoryRepository.save(Inventory(userService.idOf("test"), "Private", null))

    mvc.perform(get("/users/other/inventory/${inventory.id}")).andExpect(status().isNotFound())
    mvc
      .perform(get("/users/test/inventory/${inventory.id}/movements"))
      .andExpect(status().isForbidden())
    mvc
      .perform(json(put("/users/test/inventory/${inventory.id}"), """{"name":"Mine"}"""))
      .andExpect(status().isForbidden())
  }

  @Test
  @WithMockUser(username = "test")
  fun `another user's SKU can't be stocked`() {
    val othersProduct = productRepository.save(Product(userService.idOf("other"), "Theirs", "", ""))
    val othersSku =
      skuRepository.save(
        SKU(
          othersProduct.id!!,
          "THEIRS",
          BigDecimal.ONE,
          0,
        )
      )

    mvc
      .perform(
        json(
          post("/users/test/inventory"),
          """{"name":"Shop","items":[{"skuId":"${othersSku.id}","quantity":1}]}""",
        )
      )
      .andExpect(status().isNotFound())
    assertEquals(0, inventoryRepository.count())
  }

  private fun movements(inventoryId: String, query: String = ""): MovementPageDto =
    objectMapper.readValue(
      body(get("/users/test/inventory/$inventoryId/movements$query")),
      MovementPageDto::class.java,
    )

  private fun json(request: MockHttpServletRequestBuilder, content: String) =
    request.contentType(MediaType.APPLICATION_JSON).content(content)

  private fun body(request: MockHttpServletRequestBuilder): String =
    mvc.perform(request).andExpect(status().is2xxSuccessful()).andReturn().response.contentAsString
}

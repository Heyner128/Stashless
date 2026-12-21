package me.heyner.stashless.inventory

import java.math.BigDecimal
import java.util.UUID
import me.heyner.stashless.catalog.application.dto.OptionInputDto
import me.heyner.stashless.catalog.application.dto.OptionOutputDto
import me.heyner.stashless.catalog.application.dto.ProductInputDto
import me.heyner.stashless.catalog.application.dto.ProductOutputDto
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.application.dto.InventoryInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemOutputDto
import me.heyner.stashless.inventory.application.dto.InventoryOutputDto
import me.heyner.stashless.inventory.application.dto.MovementPageDto
import me.heyner.stashless.inventory.domain.Inventory
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.security.test.context.support.WithMockUser
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import tools.jackson.databind.ObjectMapper

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class InventoryIntegrationTests {

  @Autowired lateinit var mvc: MockMvc

  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository

  @Autowired lateinit var productRepository: ProductRepository

  @Autowired lateinit var skuRepository: SKURepository

  @Autowired lateinit var optionRepository: OptionRepository

  @Autowired lateinit var userRepository: UserRepository

  @Autowired lateinit var userService: UserService

  @Autowired lateinit var objectMapper: ObjectMapper

  @BeforeEach
  fun setup() {
    movementRepository.deleteAll()
    inventoryRepository.deleteAll()
    skuRepository.deleteAll()
    optionRepository.deleteAll()
    productRepository.deleteAll()
    userRepository.deleteAll()
    register("test")
    register("other")
  }

  private fun register(username: String) {
    val password = "teeeST@1"
    userService.signUp(
      RegisterUserDto().apply {
        email = "$username@test.com"
        this.username = username
        this.password = password
        matchingPassword = password
      }
    )
  }

  private fun itemInput(product: ProductOutputDto, option: OptionOutputDto) =
    InventoryItemInputDto().apply {
      name = "Shirt"
      marginPercentage = 10
      productUuid = product.id!!
      options = mapOf(option.name!! to option.values!!.first())
      costPrice = BigDecimal.valueOf(1L)
      quantity = 99
    }

  private fun addItem(inventoryId: UUID?, item: InventoryItemInputDto): InventoryItemOutputDto {
    val response =
      mvc
        .perform(
          post("/users/test/inventory/$inventoryId/item")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(item))
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString
    return objectMapper.readValue(response, InventoryItemOutputDto::class.java)
  }

  private fun items(inventoryId: UUID?): List<InventoryItemOutputDto> {
    val response =
      mvc
        .perform(get("/users/test/inventory/$inventoryId/item"))
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString
    return objectMapper.readValue(
      response,
      objectMapper.typeFactory.constructCollectionType(
        List::class.java,
        InventoryItemOutputDto::class.java,
      ),
    )
  }

  fun createInventory(): InventoryOutputDto {
    val inventoryInputDto = InventoryInputDto().apply { name = "MyTestInventory" }

    val response =
      mvc
        .perform(
          post("/users/test/inventory")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(inventoryInputDto))
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString

    return objectMapper.readValue(response, InventoryOutputDto::class.java)
  }

  fun createProduct(): ProductOutputDto {
    val productInputDto =
      ProductInputDto().apply {
        name = "T-Shirt"
        brand = "Adidas"
        description = "An adidas t-shirt"
      }

    val response =
      mvc
        .perform(
          post("/users/test/products")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(productInputDto))
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString

    return objectMapper.readValue(response, ProductOutputDto::class.java)
  }

  fun createOption(productUuid: UUID?): OptionOutputDto {
    val optionInputDto =
      OptionInputDto().apply {
        name = "Color"
        values = setOf("Red", "Blue", "Orange")
      }

    val response =
      mvc
        .perform(
          post("/users/test/products/$productUuid/options")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(optionInputDto))
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString

    return objectMapper.readValue(response, OptionOutputDto::class.java)
  }

  @Test
  @WithMockUser(username = "test")
  fun createInventoryTest() {
    val createdInventory = createInventory()

    assertNotNull(createdInventory)
    assertNotNull(createdInventory.id)
    assertNotNull(createdInventory.name)
    assertEquals("MyTestInventory", createdInventory.name)
  }

  @Test
  @WithMockUser(username = "test")
  fun getInventory() {
    val createdInventory = createInventory()

    val response =
      mvc
        .perform(get("/users/test/inventory/${createdInventory.id}"))
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString

    val fetched = objectMapper.readValue(response, InventoryOutputDto::class.java)
    assertNotNull(fetched)
    assertEquals(createdInventory.id, fetched.id)
    assertEquals(createdInventory.name, fetched.name)
  }

  @Test
  @WithMockUser(username = "test")
  fun updateInventory() {
    val createdInventory = createInventory()

    val inventoryInputDto = InventoryInputDto().apply { name = "UpdatedTestInventory" }

    val response =
      mvc
        .perform(
          put("/users/test/inventory/${createdInventory.id}")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(inventoryInputDto))
        )
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString

    val updated = objectMapper.readValue(response, InventoryOutputDto::class.java)
    assertNotNull(updated)
    assertEquals(inventoryInputDto.name, updated.name)
    assertEquals(createdInventory.id, updated.id)
  }

  @Test
  @WithMockUser(username = "test")
  fun deleteInventory() {
    val createdInventory = createInventory()

    mvc
      .perform(delete("/users/test/inventory/${createdInventory.id}"))
      .andExpect(status().isNoContent())
  }

  @Test
  @WithMockUser(username = "test")
  fun errorsAreInTheRequestedLanguage() {
    val missing = "/users/test/inventory/${UUID.randomUUID()}"
    mvc
      .perform(get(missing).header("Accept-Language", "fr-FR,fr;q=0.9"))
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.detail").value("Inventaire introuvable."))
    mvc
      .perform(get(missing).header("Accept-Language", "de"))
      .andExpect(jsonPath("$.detail").value("Inventory not found."))
    mvc
      .perform(
        post("/users/test/inventory")
          .header("Accept-Language", "es")
          .contentType(MediaType.APPLICATION_JSON)
          .content("""{"name": "ab"}""")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.detail").value("El nombre debe tener al menos 4 caracteres."))
  }

  @Test
  @WithMockUser(username = "test")
  fun inventoryListShowsStock() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    addItem(inventory.id, itemInput(product, option))
    addItem(
      inventory.id,
      itemInput(product, option).apply {
        name = "Empty"
        quantity = 0
      },
    )

    mvc
      .perform(get("/users/test/inventory"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].itemCount").value(2))
      .andExpect(jsonPath("$[0].onHand").value(99))
      .andExpect(jsonPath("$[0].outOfStock").value(1))
  }

  @Test
  @WithMockUser(username = "test")
  fun productListShowsVariantsAndStockAcrossInventories() {
    val product = createProduct()
    val option = createOption(product.id)
    addItem(createInventory().id, itemInput(product, option))
    val backRoom =
      mvc
        .perform(
          post("/users/test/inventory")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""{"name": "Back room"}""")
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString
        .let { objectMapper.readValue(it, InventoryOutputDto::class.java) }
    addItem(backRoom.id, itemInput(product, option).apply { quantity = 1 })

    mvc
      .perform(get("/users/test/products"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].variants").value(2))
      .andExpect(jsonPath("$[0].onHand").value(100))
  }

  @Test
  @WithMockUser(username = "test")
  fun addInventoryItem() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    assertEquals(3, option.values!!.size)

    val item = addItem(inventory.id, itemInput(product, option))

    assertNotNull(item.uuid)
    assertEquals(99, item.quantity)
    assertEquals(product.id, item.productUuid)
    assertEquals(1, item.options!!.size)
    assertTrue(option.values!!.contains(item.options!!["Color"]))
    assertEquals(1, items(inventory.id).size)
  }

  @Test
  @WithMockUser(username = "test")
  fun updateInventoryItem() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = addItem(inventory.id, itemInput(product, option))

    val update =
      itemInput(product, option).apply {
        quantity = 5
        options = mapOf("Color" to "Blue")
      }
    val response =
      mvc
        .perform(
          put("/users/test/inventory/${inventory.id}/item/${item.uuid}")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(update))
        )
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString
    val updated = objectMapper.readValue(response, InventoryItemOutputDto::class.java)

    assertEquals(item.uuid, updated.uuid)
    assertEquals(5, updated.quantity)
    assertEquals("Blue", updated.options!!["Color"])
  }

  @Test
  @WithMockUser(username = "test")
  fun rejectsUnknownOptionValue() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = itemInput(product, option).apply { options = mapOf("Color" to "Pink") }

    mvc
      .perform(
        post("/users/test/inventory/${inventory.id}/item")
          .contentType(MediaType.APPLICATION_JSON)
          .content(objectMapper.writeValueAsString(item))
      )
      .andExpect(status().isNotFound())
  }

  @Test
  @WithMockUser(username = "test")
  fun deleteInventoryItem() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = addItem(inventory.id, itemInput(product, option))

    mvc
      .perform(delete("/users/test/inventory/${inventory.id}/item/${item.uuid}"))
      .andExpect(status().isNoContent())

    assertTrue(items(inventory.id).isEmpty())
    assertFalse(skuRepository.existsById(item.uuid!!))
  }

  @Test
  @WithMockUser(username = "other")
  fun cannotReadAnotherUsersInventory() {
    val inventory = inventoryRepository.save(Inventory(userService.idOf("test"), "Private", null))

    mvc.perform(get("/users/other/inventory/${inventory.id}")).andExpect(status().isNotFound())
  }

  private fun movements(inventoryId: UUID?, query: String = ""): MovementPageDto =
    objectMapper.readValue(
      mvc
        .perform(get("/users/test/inventory/$inventoryId/movements$query"))
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString,
      MovementPageDto::class.java,
    )

  private fun putItem(inventoryId: UUID?, itemId: UUID?, item: InventoryItemInputDto) {
    mvc
      .perform(
        put("/users/test/inventory/$inventoryId/item/$itemId")
          .contentType(MediaType.APPLICATION_JSON)
          .content(objectMapper.writeValueAsString(item))
      )
      .andExpect(status().isOk())
  }

  @Test
  @WithMockUser(username = "test")
  fun everyQuantityChangeIsAMovement() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = addItem(inventory.id, itemInput(product, option))
    putItem(inventory.id, item.uuid, itemInput(product, option).apply { quantity = 5 })
    putItem(inventory.id, item.uuid, itemInput(product, option).apply { quantity = 5 })
    mvc
      .perform(delete("/users/test/inventory/${inventory.id}/item/${item.uuid}"))
      .andExpect(status().isNoContent())

    val history = movements(inventory.id).items
    assertEquals(
      listOf(
        Triple(MovementReason.REMOVED, -5, 0),
        Triple(MovementReason.ADJUSTED, -94, 5),
        Triple(MovementReason.RECEIVED, 99, 99),
      ),
      history.map { Triple(it.reason, it.change, it.quantityAfter) },
    )
    assertTrue(history.all { it.skuName == "Shirt" && it.createdBy == "test" })
  }

  @Test
  @WithMockUser(username = "test")
  fun historyIsPagedAndFilteredByItem() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val first = addItem(inventory.id, itemInput(product, option))
    addItem(inventory.id, itemInput(product, option).apply { name = "Other shirt" })

    assertEquals(2, movements(inventory.id).items.size)
    val onePerPage = movements(inventory.id, "?size=1&page=1")
    assertEquals(1, onePerPage.items.size)
    assertEquals(2, onePerPage.totalPages)
    val filtered = movements(inventory.id, "?sku=${first.uuid}").items
    assertEquals(listOf(first.uuid), filtered.map { it.skuId })
  }

  @Test
  @WithMockUser(username = "test")
  fun latestMovementMatchesTheStockedQuantity() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = addItem(inventory.id, itemInput(product, option))
    listOf(40, 70, 0, 12).forEach {
      putItem(inventory.id, item.uuid, itemInput(product, option).apply { quantity = it })
    }

    val history = movements(inventory.id).items
    assertEquals(12, history.first().quantityAfter)
    assertEquals(12, history.sumOf { it.change })
    assertEquals(12, items(inventory.id).single().quantity)
  }

  @Test
  @WithMockUser(username = "test")
  fun deletingAnInventoryDeletesItsHistory() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    addItem(inventory.id, itemInput(product, option))

    mvc.perform(delete("/users/test/inventory/${inventory.id}")).andExpect(status().isNoContent())

    assertEquals(0, movementRepository.count())
  }

  @Test
  @WithMockUser(username = "other")
  fun cannotReadAnotherUsersHistory() {
    val inventory = inventoryRepository.save(Inventory(userService.idOf("test"), "Private", null))

    mvc
      .perform(get("/users/other/inventory/${inventory.id}/movements"))
      .andExpect(status().isNotFound())
    mvc
      .perform(get("/users/test/inventory/${inventory.id}/movements"))
      .andExpect(status().isForbidden())
  }

  @Test
  @WithMockUser(username = "test")
  fun reorderPointIsSavedChangedAndCleared() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)
    val item = addItem(inventory.id, itemInput(product, option).apply { reorderPoint = 5 })
    assertEquals(5, item.reorderPoint)

    putItem(inventory.id, item.uuid, itemInput(product, option).apply { reorderPoint = 0 })
    assertEquals(0, items(inventory.id).single().reorderPoint)

    putItem(inventory.id, item.uuid, itemInput(product, option).apply { reorderPoint = null })
    assertEquals(null, items(inventory.id).single().reorderPoint)
  }

  @Test
  @WithMockUser(username = "test")
  fun negativeReorderPointIsRejected() {
    val inventory = createInventory()
    val product = createProduct()
    val option = createOption(product.id)

    mvc
      .perform(
        post("/users/test/inventory/${inventory.id}/item")
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            objectMapper.writeValueAsString(itemInput(product, option).apply { reorderPoint = -1 })
          )
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.detail").value("The reorder point can’t be negative."))
    assertEquals(0, skuRepository.count())
  }

  @Test
  @WithMockUser(username = "other")
  fun cannotSetAnotherUsersReorderPoint() {
    val inventory = inventoryRepository.save(Inventory(userService.idOf("test"), "Private", null))

    mvc
      .perform(
        put("/users/test/inventory/${inventory.id}/item/${UUID.randomUUID()}")
          .contentType(MediaType.APPLICATION_JSON)
          .content("""{"reorderPoint": 3}""")
      )
      .andExpect(status().isForbidden())
  }
}

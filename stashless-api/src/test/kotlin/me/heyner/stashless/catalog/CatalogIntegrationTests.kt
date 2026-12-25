package me.heyner.stashless.catalog

import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.security.test.context.support.WithMockUser
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import tools.jackson.databind.JsonNode
import tools.jackson.databind.ObjectMapper

/** Products with their options and SKUs through the API, each user reaching only their own. */
@SpringBootTest
@AutoConfigureMockMvc
class CatalogIntegrationTests {
  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var objectMapper: ObjectMapper
  @Autowired lateinit var userService: UserService
  @Autowired lateinit var userRepository: UserRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository

  @BeforeEach
  fun setUp() {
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

  @Test
  @WithMockUser(username = "test")
  fun `a product is saved with its options and SKUs in one request`() {
    val created = createShirt()
    val id = created["id"].asText()
    val small = created["skus"].first { it["name"].asText() == "TSHIRT-S" }["id"].asText()
    assertEquals(2, created["skus"].size())

    // Change S's price, drop M, add L: one request.
    body(
      json(
        put("/users/test/products/$id"),
        """{"name":"T-shirt","brand":"Acme","description":"Cotton",
          "options":[{"name":"Size","values":["S","L"]}],
          "skus":[{"id":"$small","name":"TSHIRT-S","costPrice":3,"marginPercentage":50,
                   "options":{"Size":"S"}},
                  {"name":"TSHIRT-L","costPrice":4,"marginPercentage":50,"options":{"Size":"L"}}]}""",
      )
    )

    mvc
      .perform(get("/users/test/products/$id"))
      .andExpect(jsonPath("$.options[0].values.length()").value(2))
      .andExpect(jsonPath("$.skus.length()").value(2))
      .andExpect(jsonPath("$.skus[?(@.name == 'TSHIRT-S')].costPrice").value(3.0))
      .andExpect(jsonPath("$.skus[?(@.name == 'TSHIRT-L')].options.Size").value("L"))
    mvc
      .perform(get("/users/test/skus"))
      .andExpect(jsonPath("$.length()").value(2))
      .andExpect(jsonPath("$[0].productName").value("T-shirt"))

    mvc.perform(delete("/users/test/products/$id")).andExpect(status().isNoContent())
    mvc.perform(get("/users/test/products/$id")).andExpect(status().isNotFound())
    assertEquals(0, skuRepository.count())
  }

  @Test
  @WithMockUser(username = "test")
  fun `a SKU with an unknown option value saves nothing`() {
    mvc
      .perform(
        json(
          post("/users/test/products"),
          """{"name":"T-shirt","brand":"Acme","description":"",
            "options":[{"name":"Size","values":["S"]}],
            "skus":[{"name":"TSHIRT-XL","costPrice":2,"options":{"Size":"XL"}}]}""",
        )
      )
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.detail").value("The option Size has no value XL."))

    assertEquals(0, productRepository.count())
  }

  @Test
  @WithMockUser(username = "test")
  fun `a stocked SKU or product can't be deleted`() {
    val created = createShirt()
    val id = created["id"].asText()
    val small = created["skus"][0]["id"].asText()
    body(
      json(
        post("/users/test/inventory"),
        """{"name":"Shop","items":[{"skuId":"$small","quantity":3}]}""",
      )
    )

    mvc
      .perform(
        json(
          put("/users/test/products/$id"),
          """{"name":"Renamed","brand":"Acme","description":"","skus":[]}""",
        )
      )
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.detail").value("A SKU of this product is stocked in an inventory."))
    mvc.perform(get("/users/test/products/$id")).andExpect(jsonPath("$.name").value("T-shirt"))
    mvc
      .perform(delete("/users/test/products/$id"))
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.detail").value("The product T-shirt is stocked in an inventory."))
  }

  @Test
  @WithMockUser(username = "other")
  fun `another user's products can't be read or changed`() {
    val id = productRepository.save(Product(userService.idOf("test"), "Private", "", "")).id

    // Under their own name the product doesn't exist; under its owner's name access is denied.
    mvc.perform(get("/users/other/products/$id")).andExpect(status().isNotFound())
    mvc.perform(delete("/users/other/products/$id")).andExpect(status().isNotFound())
    mvc.perform(get("/users/test/products")).andExpect(status().isForbidden())
    mvc.perform(get("/users/test/skus")).andExpect(status().isForbidden())
    mvc.perform(delete("/users/test/products/$id")).andExpect(status().isForbidden())
    mvc.perform(get("/users/other/products")).andExpect(jsonPath("$.length()").value(0))
  }

  private fun createShirt(): JsonNode =
    objectMapper.readTree(
      body(
        json(
          post("/users/test/products"),
          """{"name":"T-shirt","brand":"Acme","description":"Cotton",
            "options":[{"name":"Size","values":["S","M"]}],
            "skus":[{"name":"TSHIRT-S","costPrice":2,"marginPercentage":50,"options":{"Size":"S"}},
                    {"name":"TSHIRT-M","costPrice":2,"marginPercentage":50,"options":{"Size":"M"}}]}""",
        )
      )
    )

  private fun json(request: MockHttpServletRequestBuilder, content: String) =
    request.contentType(MediaType.APPLICATION_JSON).content(content)

  private fun body(request: MockHttpServletRequestBuilder): String =
    mvc.perform(request).andExpect(status().is2xxSuccessful()).andReturn().response.contentAsString
}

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
import tools.jackson.databind.ObjectMapper

/** Products and their options through the API, and that each user reaches only their own. */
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
  fun `a product is created with its options, changed and deleted`() {
    val id = createProduct()
    mvc
      .perform(
        json(post("/users/test/products/$id/options"), """{"name":"Size","values":["S","M"]}""")
      )
      .andExpect(status().isCreated())

    mvc
      .perform(
        json(
          put("/users/test/products/$id"),
          """{"name":"Hoodie","brand":"Acme","description":"Fleece"}""",
        )
      )
      .andExpect(status().isOk())
    mvc
      .perform(get("/users/test/products/$id"))
      .andExpect(jsonPath("$.name").value("Hoodie"))
      .andExpect(jsonPath("$.description").value("Fleece"))
    mvc
      .perform(get("/users/test/products/$id/options"))
      .andExpect(jsonPath("$[0].name").value("Size"))
      .andExpect(jsonPath("$[0].values.length()").value(2))

    mvc.perform(delete("/users/test/products/$id")).andExpect(status().isNoContent())
    mvc.perform(get("/users/test/products/$id")).andExpect(status().isNotFound())
  }

  @Test
  @WithMockUser(username = "test")
  fun `a product with stock can't be deleted`() {
    val id = createProduct()
    val inventory =
      objectMapper
        .readTree(body(json(post("/users/test/inventory"), """{"name":"Shop"}""")))
        .get("id")
        .asText()
    body(
      json(
        post("/users/test/inventory/$inventory/item"),
        """{"productUuid":"$id","name":"TSHIRT","costPrice":2,"marginPercentage":50,"quantity":3}""",
      )
    )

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
    mvc.perform(delete("/users/test/products/$id")).andExpect(status().isForbidden())
    mvc.perform(get("/users/other/products")).andExpect(jsonPath("$.length()").value(0))
  }

  private fun createProduct(): String =
    objectMapper
      .readTree(
        body(
          json(
            post("/users/test/products"),
            """{"name":"T-shirt","brand":"Acme","description":"Cotton"}""",
          )
        )
      )
      .get("id")
      .asText()

  private fun json(request: MockHttpServletRequestBuilder, content: String) =
    request.contentType(MediaType.APPLICATION_JSON).content(content)

  private fun body(request: MockHttpServletRequestBuilder): String =
    mvc.perform(request).andExpect(status().is2xxSuccessful()).andReturn().response.contentAsString
}

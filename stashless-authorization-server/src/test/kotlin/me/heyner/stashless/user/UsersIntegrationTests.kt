package me.heyner.stashless.user

import com.fasterxml.jackson.databind.ObjectMapper
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto
import me.heyner.stashless.identity.domain.Authority
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.domain.InventoryRepository
import org.hamcrest.MatcherAssert.assertThat
import org.hamcrest.Matchers.equalTo
import org.hamcrest.Matchers.notNullValue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.web.client.TestRestTemplate
import org.springframework.http.MediaType
import org.springframework.security.test.context.support.WithMockUser
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class UsersIntegrationTests {

  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var restTemplate: TestRestTemplate
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var userRepository: UserRepository

  val objectMapper = ObjectMapper()

  @BeforeEach
  fun setUp() {
    inventoryRepository.deleteAll()

    skuRepository.deleteAll()

    optionRepository.deleteAll()

    productRepository.deleteAll()

    userRepository.deleteAll()
  }

  fun createUser(): UpdateUserDto {
    val registerUserDto =
      RegisterUserDto().apply {
        email = "test@test.com"
        username = "test"
        password = "teeeST@1"
        matchingPassword = "teeeST@1"
      }

    val response =
      mvc
        .perform(
          post("/users")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(registerUserDto))
        )
        .andExpect(status().isCreated())
        .andReturn()
        .response
        .contentAsString

    return objectMapper.readValue(response, UpdateUserDto::class.java)
  }

  @Test
  @DisplayName(
    "POST to /users with email, username and password returns OK and the user information "
  )
  fun testRegisterUser() {
    val createdUser = createUser()

    assertThat(createdUser.username, equalTo("test"))
    assertThat(createdUser.email, equalTo("test@test.com"))
  }

  @Test
  @WithMockUser(username = "test")
  fun testUpdateUserDetails() {
    val created = createUser()

    val toUpdate =
      UpdateUserDto().apply {
        username = "test2"
        email = "test@test.com"
        authorities = setOf(Authority.USER)
      }

    val response =
      mvc
        .perform(
          put("/users/${created.username}")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(toUpdate))
        )
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString

    val updated = objectMapper.readValue(response, UpdateUserDto::class.java)

    assertThat(updated.username, notNullValue())
    assertThat(updated.email, notNullValue())
    assertThat(updated.username, equalTo("test2"))
    assertThat(updated.email, equalTo("test@test.com"))
  }
}

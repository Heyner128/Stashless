package me.heyner.stashless.user

import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.hamcrest.MatcherAssert.assertThat
import org.hamcrest.Matchers.equalTo
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import tools.jackson.databind.ObjectMapper

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class UsersIntegrationTests {

  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var userRepository: UserRepository
  @Autowired lateinit var passwordEncoder: PasswordEncoder

  val objectMapper = ObjectMapper()

  @BeforeEach
  fun setUp() {
    movementRepository.deleteAll()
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

  private fun update(username: String, body: Any) =
    mvc.perform(
      put("/users/$username")
        .with(jwt().jwt { it.subject("test") })
        .contentType(MediaType.APPLICATION_JSON)
        .content(objectMapper.writeValueAsString(body))
    )

  @Test
  fun testUpdateUserDetails() {
    val created = createUser()

    val response =
      update(
          created.username,
          UpdateUserDto().apply {
            username = "test"
            email = "new@test.com"
          },
        )
        .andExpect(status().isOk())
        .andReturn()
        .response
        .contentAsString

    val updated = objectMapper.readValue(response, UpdateUserDto::class.java)
    assertThat(updated.username, equalTo("test"))
    assertThat(updated.email, equalTo("new@test.com"))
  }

  @Test
  fun `the low-stock email is turned off from the profile, in the language in use`() {
    createUser()

    mvc
      .perform(
        put("/users/test")
          .with(jwt().jwt { it.subject("test") })
          .header("Accept-Language", "fr-FR")
          .contentType(MediaType.APPLICATION_JSON)
          .content("""{"username":"test","email":"test@test.com","lowStockEmail":false}""")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.lowStockEmail").value(false))

    val user = userRepository.findByUsername("test")!!
    assertThat(user.lowStockEmail, equalTo(false))
    assertThat(user.language, equalTo("fr"))
  }

  @Test
  fun testChangePassword() {
    createUser()
    // A map: UpdateUserDto never serializes oldPassword (write-only).
    val body =
      mapOf(
        "username" to "test",
        "email" to "test@test.com",
        "oldPassword" to "teeeST@1",
        "newPassword" to "neeewST@2",
        "newMatchingPassword" to "neeewST@2",
      )

    update("test", body).andExpect(status().isOk())
    assertThat(
      passwordEncoder.matches("neeewST@2", userRepository.findByUsername("test")!!.password),
      equalTo(true),
    )
  }

  @Test
  fun testChangePasswordWithWrongCurrentPassword() {
    createUser()
    // A map: UpdateUserDto never serializes oldPassword (write-only).
    val body =
      mapOf(
        "username" to "test",
        "email" to "test@test.com",
        "oldPassword" to "wrong",
        "newPassword" to "neeewST@2",
        "newMatchingPassword" to "neeewST@2",
      )

    update("test", body)
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.detail").value("The current password isn’t correct."))
  }

  @Test
  fun testUpdateToTakenEmail() {
    createUser()
    mvc
      .perform(
        post("/users")
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            objectMapper.writeValueAsString(
              RegisterUserDto().apply {
                email = "other@test.com"
                username = "other"
                password = "teeeST@1"
                matchingPassword = "teeeST@1"
              }
            )
          )
      )
      .andExpect(status().isCreated())

    update(
        "test",
        UpdateUserDto().apply {
          username = "test"
          email = "other@test.com"
        },
      )
      .andExpect(status().isConflict())
  }

  @Test
  fun testUsersCanOnlyReadAndChangeTheirOwnAccount() {
    createUser()

    mvc
      .perform(get("/users/test").with(jwt().jwt { it.subject("test") }))
      .andExpect(status().isOk())
    mvc
      .perform(get("/users/test").with(jwt().jwt { it.subject("someone") }))
      .andExpect(status().isForbidden())
    mvc.perform(get("/users/test")).andExpect(status().isUnauthorized())
    mvc
      .perform(
        put("/users/test")
          .with(jwt().jwt { it.subject("someone") })
          .contentType(MediaType.APPLICATION_JSON)
          .content(
            objectMapper.writeValueAsString(
              UpdateUserDto().apply {
                username = "test"
                email = "hijack@test.com"
              }
            )
          )
      )
      .andExpect(status().isForbidden())
  }
}

package me.heyner.stashless.oidc

import java.security.MessageDigest
import java.util.Base64
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.domain.UserRepository
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.mock.web.MockHttpSession
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.springframework.web.util.UriComponentsBuilder

/** How the SPA signs in: log in, authorization code with PKCE, then the code for tokens. */
@SpringBootTest
@AutoConfigureMockMvc
class SpaSignInTests {
  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var userService: UserService
  @Autowired lateinit var userRepository: UserRepository

  @Value(
    "\${spring.security.oauth2.authorizationserver.client.stashless.registration.redirect-uris[1]}"
  )
  lateinit var redirectUri: String

  private val verifier = "a-code-verifier-that-is-long-enough-for-pkce-0123456789"
  private val challenge =
    Base64.getUrlEncoder()
      .withoutPadding()
      .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray()))

  @BeforeEach
  fun setUp() {
    userRepository.findByUsername("ana")?.let(userRepository::delete)
    userService.signUp(
      RegisterUserDto().apply {
        email = "ana@test.com"
        username = "ana"
        password = "Secret@pass1"
        matchingPassword = "Secret@pass1"
      }
    )
  }

  @Test
  fun `a signed-in user's code and verifier get tokens`() {
    mvc
      .perform(token(code(), verifier))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.access_token").isString())
      .andExpect(jsonPath("$.id_token").isString())
  }

  @Test
  fun `a code without its verifier gets no token`() {
    // Without one the public client can't authenticate (sent to log in); a wrong one is refused.
    for (wrong in listOf(null, "$verifier-wrong")) {
      val response = mvc.perform(token(code(), wrong)).andReturn().response
      assertTrue(response.status !in 200..299, "status ${response.status}")
      assertTrue("access_token" !in response.contentAsString)
    }
  }

  /** Logs in on the session and asks for a code, as the SPA's redirect does. */
  private fun code(): String {
    val session = MockHttpSession()
    mvc
      .perform(
        post("/login")
          .session(session)
          .with(csrf())
          .param("username", "ana")
          .param("password", "Secret@pass1")
      )
      .andExpect(status().is3xxRedirection())
    val location =
      mvc
        .perform(
          get(
              UriComponentsBuilder.fromPath("/oauth2/authorize")
                .queryParam("response_type", "code")
                .queryParam("client_id", "stashless")
                .queryParam("redirect_uri", redirectUri)
                .queryParam("scope", "openid profile")
                .queryParam("state", "s")
                .queryParam("code_challenge", challenge)
                .queryParam("code_challenge_method", "S256")
                .encode()
                .build()
                .toUri()
            )
            .session(session)
        )
        .andExpect(status().is3xxRedirection())
        .andReturn()
        .response
        .redirectedUrl!!
    assertTrue(location.startsWith(redirectUri), location)
    return UriComponentsBuilder.fromUriString(location).build().queryParams.getFirst("code")!!
  }

  private fun token(code: String, verifier: String?) =
    post("/oauth2/token")
      .param("grant_type", "authorization_code")
      .param("client_id", "stashless")
      .param("code", code)
      .param("redirect_uri", redirectUri)
      .apply { verifier?.let { param("code_verifier", it) } }
}

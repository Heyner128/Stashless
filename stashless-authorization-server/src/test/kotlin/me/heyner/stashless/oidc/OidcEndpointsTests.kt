package me.heyner.stashless.oidc

import org.hamcrest.MatcherAssert.assertThat
import org.hamcrest.Matchers.equalTo
import org.hamcrest.Matchers.notNullValue
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.test.web.client.TestRestTemplate
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Primary
import org.springframework.http.RequestEntity
import org.springframework.security.crypto.password.NoOpPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class OidcEndpointsTests {

  @Autowired private lateinit var jwtDecoder: JwtDecoder

  @TestConfiguration
  class PasswordEncoderConfiguration {
    @Bean
    @Primary
    @Suppress("DEPRECATION")
    fun passwordEncoder(): PasswordEncoder = NoOpPasswordEncoder.getInstance()
  }

  @Autowired lateinit var restTemplate: TestRestTemplate
  @Autowired lateinit var registeredClientRepository: RegisteredClientRepository
  private val testOidcClientId = "test-oidc-client"

  @Test
  @DisplayName("well known endpoint works")
  fun wellKnownEndpoint() {
    val response =
      restTemplate.getForEntity("/.well-known/openid-configuration", String::class.java)
    assertThat(response.statusCode.is2xxSuccessful, equalTo(true))
  }

  @Test
  @DisplayName("token endpoint returns a valid jwt token")
  fun tokenEndpoint() {
    val registeredClient = registeredClientRepository.findByClientId(testOidcClientId)
    assertThat(registeredClient, notNullValue())
    assertThat(registeredClient!!.clientId, equalTo(testOidcClientId))
    assertThat(registeredClient.clientSecret, notNullValue())
    val authorizationEndpoint = "/oauth2/token"

    val request =
      RequestEntity.post(authorizationEndpoint)
        .header("Content-Type", "application/x-www-form-urlencoded")
        .body(
          "grant_type=client_credentials&client_id=${registeredClient.clientId}" +
            "&client_secret=${registeredClient.clientSecret}"
        )

    val response = restTemplate.exchange(request, String::class.java)

    assertThat(response.statusCode.is2xxSuccessful, equalTo(true))
  }
}

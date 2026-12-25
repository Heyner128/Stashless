package me.heyner.stashless.oidc

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.test.web.servlet.client.RestTestClient

/** The SPA's client as it ships: public, authorization code with PKCE, nothing else. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureRestTestClient
class OidcClientTests {
  @Autowired lateinit var clients: RegisteredClientRepository
  @Autowired lateinit var restClient: RestTestClient

  @Test
  fun `the SPA is a public client that must use PKCE`() {
    val client = clients.findByClientId("stashless")!!
    assertNull(client.clientSecret)
    assertEquals(setOf(ClientAuthenticationMethod.NONE), client.clientAuthenticationMethods)
    assertEquals(setOf(AuthorizationGrantType.AUTHORIZATION_CODE), client.authorizationGrantTypes)
    assertTrue(client.clientSettings.isRequireProofKey)
  }

  @Test
  fun `discovery advertises PKCE with S256`() {
    restClient
      .get()
      .uri("/.well-known/openid-configuration")
      .exchange()
      .expectStatus()
      .isOk()
      .expectBody()
      .jsonPath("$.code_challenge_methods_supported[0]")
      .isEqualTo("S256")
  }
}

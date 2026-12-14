package me.heyner.stashless.oidc

import org.hamcrest.MatcherAssert.assertThat
import org.hamcrest.Matchers.equalTo
import org.hamcrest.Matchers.notNullValue
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.security.oauth2.server.authorization.autoconfigure.servlet.OAuth2AuthorizationServerProperties
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class OidcClientRegistrationTests {
  @Autowired lateinit var registeredClientRepository: RegisteredClientRepository
  @Autowired lateinit var configurationProperties: OAuth2AuthorizationServerProperties
  @Autowired lateinit var jdbcTemplate: JdbcTemplate

  @Test
  @DisplayName("test client is registered")
  fun testClientIsRegistered() {
    val propertiesClient = configurationProperties.client["oidc-client"]!!
    val registeredClient =
      registeredClientRepository.findByClientId(propertiesClient.registration.clientId!!)
    assertThat(registeredClient, notNullValue())
    assertThat(registeredClient!!.clientId, equalTo(propertiesClient.registration.clientId))
    assertThat(registeredClient.clientSecret, equalTo(propertiesClient.registration.clientSecret))
  }

  @Test
  @DisplayName("test client is on the database")
  fun testClientInDatabase() {
    val numberOfClients =
      jdbcTemplate.queryForObject("SELECT COUNT(*) FROM oauth2_registered_client", Int::class.java)
    assertThat(numberOfClients, notNullValue())
    assertThat(numberOfClients, equalTo(1))
  }
}

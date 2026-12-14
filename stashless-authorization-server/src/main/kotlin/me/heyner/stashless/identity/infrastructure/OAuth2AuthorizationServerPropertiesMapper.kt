package me.heyner.stashless.identity.infrastructure

import java.util.Locale
import org.springframework.boot.autoconfigure.security.oauth2.server.servlet.OAuth2AuthorizationServerProperties
import org.springframework.boot.context.properties.PropertyMapper
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import org.springframework.security.oauth2.jose.jws.JwsAlgorithm
import org.springframework.security.oauth2.jose.jws.MacAlgorithm
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings
import org.springframework.security.oauth2.server.authorization.settings.OAuth2TokenFormat
import org.springframework.security.oauth2.server.authorization.settings.TokenSettings

class OAuth2AuthorizationServerPropertiesMapper
internal constructor(private val properties: OAuth2AuthorizationServerProperties) {

  internal fun asRegisteredClients(): List<RegisteredClient> =
    properties.client.map { (registrationId, client) ->
      getRegisteredClient(registrationId, client)
    }

  private fun getRegisteredClient(
    registrationId: String,
    client: OAuth2AuthorizationServerProperties.Client,
  ): RegisteredClient {
    val registration = client.registration
    val map = PropertyMapper.get().alwaysApplyingWhenNonNull()
    val builder = RegisteredClient.withId(registrationId)
    map.from(registration.clientId).to { builder.clientId(it) }
    map.from(registration.clientSecret).to { builder.clientSecret(it) }
    map.from(registration.clientName).to { builder.clientName(it) }
    registration.clientAuthenticationMethods.forEach { method ->
      map
        .from(method)
        .`as` { ClientAuthenticationMethod(it) }
        .to { builder.clientAuthenticationMethod(it) }
    }
    registration.authorizationGrantTypes.forEach { grantType ->
      map
        .from(grantType)
        .`as` { AuthorizationGrantType(it) }
        .to { builder.authorizationGrantType(it) }
    }
    registration.redirectUris.forEach { uri -> map.from(uri).to { builder.redirectUri(it) } }
    registration.postLogoutRedirectUris.forEach { uri ->
      map.from(uri).to { builder.postLogoutRedirectUri(it) }
    }
    registration.scopes.forEach { scope -> map.from(scope).to { builder.scope(it) } }
    builder.clientSettings(getClientSettings(client, map))
    builder.tokenSettings(getTokenSettings(client, map))
    return builder.build()
  }

  private fun getClientSettings(
    client: OAuth2AuthorizationServerProperties.Client,
    map: PropertyMapper,
  ): ClientSettings {
    val builder = ClientSettings.builder()
    map.from(client.isRequireProofKey).to { builder.requireProofKey(it) }
    map.from(client.isRequireAuthorizationConsent).to { builder.requireAuthorizationConsent(it) }
    map.from(client.jwkSetUri).to { builder.jwkSetUrl(it) }
    map
      .from(client.tokenEndpointAuthenticationSigningAlgorithm)
      .`as` { jwsAlgorithm(it) }
      .to { builder.tokenEndpointAuthenticationSigningAlgorithm(it) }
    return builder.build()
  }

  private fun getTokenSettings(
    client: OAuth2AuthorizationServerProperties.Client,
    map: PropertyMapper,
  ): TokenSettings {
    val token = client.token
    val builder = TokenSettings.builder()
    map.from(token.authorizationCodeTimeToLive).to { builder.authorizationCodeTimeToLive(it) }
    map.from(token.accessTokenTimeToLive).to { builder.accessTokenTimeToLive(it) }
    map
      .from(token.accessTokenFormat)
      .`as` { OAuth2TokenFormat(it) }
      .to { builder.accessTokenFormat(it) }
    map.from(token.deviceCodeTimeToLive).to { builder.deviceCodeTimeToLive(it) }
    map.from(token.isReuseRefreshTokens).to { builder.reuseRefreshTokens(it) }
    map.from(token.refreshTokenTimeToLive).to { builder.refreshTokenTimeToLive(it) }
    map
      .from(token.idTokenSignatureAlgorithm)
      .`as` { signatureAlgorithm(it) }
      .to { builder.idTokenSignatureAlgorithm(it) }
    return builder.build()
  }

  private fun jwsAlgorithm(signingAlgorithm: String): JwsAlgorithm? {
    val name = signingAlgorithm.uppercase(Locale.ROOT)
    return SignatureAlgorithm.from(name) ?: MacAlgorithm.from(name)
  }

  private fun signatureAlgorithm(signatureAlgorithm: String): SignatureAlgorithm? =
    SignatureAlgorithm.from(signatureAlgorithm.uppercase(Locale.ROOT))
}

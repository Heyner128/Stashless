package me.heyner.stashless.identity.infrastructure.oauth2

import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.IdClass
import jakarta.persistence.Table
import java.io.Serializable
import java.time.Instant

// Persistence records for Spring Authorization Server state (not domain aggregates): flat
// columns plus JSON strings written with Spring Security's allow-listed JsonMapper.

@Entity
@Table(name = "oauth2_registered_client")
class Client(
  @Id var id: String = "",
  var clientId: String = "",
  var clientIdIssuedAt: Instant? = null,
  var clientSecret: String? = null,
  var clientSecretExpiresAt: Instant? = null,
  var clientName: String = "",
  var clientAuthenticationMethods: String = "",
  var authorizationGrantTypes: String = "",
  var redirectUris: String? = null,
  var postLogoutRedirectUris: String? = null,
  var scopes: String = "",
  var clientSettings: String = "",
  var tokenSettings: String = "",
)

@Entity
@Table(name = "oauth2_authorization")
class Authorization(
  @Id var id: String = "",
  var registeredClientId: String = "",
  var principalName: String = "",
  var authorizationGrantType: String = "",
  var authorizedScopes: String? = null,
  var attributes: String? = null,
  var state: String? = null,
  var authorizationCodeValue: String? = null,
  var authorizationCodeIssuedAt: Instant? = null,
  var authorizationCodeExpiresAt: Instant? = null,
  var authorizationCodeMetadata: String? = null,
  var accessTokenValue: String? = null,
  var accessTokenIssuedAt: Instant? = null,
  var accessTokenExpiresAt: Instant? = null,
  var accessTokenMetadata: String? = null,
  var accessTokenType: String? = null,
  var accessTokenScopes: String? = null,
  var refreshTokenValue: String? = null,
  var refreshTokenIssuedAt: Instant? = null,
  var refreshTokenExpiresAt: Instant? = null,
  var refreshTokenMetadata: String? = null,
  var oidcIdTokenValue: String? = null,
  var oidcIdTokenIssuedAt: Instant? = null,
  var oidcIdTokenExpiresAt: Instant? = null,
  var oidcIdTokenMetadata: String? = null,
  var oidcIdTokenClaims: String? = null,
  var userCodeValue: String? = null,
  var userCodeIssuedAt: Instant? = null,
  var userCodeExpiresAt: Instant? = null,
  var userCodeMetadata: String? = null,
  var deviceCodeValue: String? = null,
  var deviceCodeIssuedAt: Instant? = null,
  var deviceCodeExpiresAt: Instant? = null,
  var deviceCodeMetadata: String? = null,
)

@Entity
@Table(name = "oauth2_authorization_consent")
@IdClass(AuthorizationConsent.Key::class)
class AuthorizationConsent(
  @Id var registeredClientId: String = "",
  @Id var principalName: String = "",
  var authorities: String = "",
) {
  data class Key(var registeredClientId: String = "", var principalName: String = "") : Serializable
}

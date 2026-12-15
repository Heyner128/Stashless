package me.heyner.stashless.identity.infrastructure.oauth2

import org.springframework.data.jpa.repository.JpaRepository

interface ClientRepository : JpaRepository<Client, String> {
  fun findByClientId(clientId: String): Client?
}

interface AuthorizationRepository : JpaRepository<Authorization, String> {
  fun findByState(state: String): Authorization?

  fun deleteByPrincipalNameIn(principalNames: Collection<String>)

  fun findByAuthorizationCodeValue(authorizationCode: String): Authorization?

  fun findByAccessTokenValue(accessToken: String): Authorization?

  fun findByRefreshTokenValue(refreshToken: String): Authorization?

  fun findByOidcIdTokenValue(idToken: String): Authorization?

  fun findByUserCodeValue(userCode: String): Authorization?

  fun findByDeviceCodeValue(deviceCode: String): Authorization?

  fun findByStateOrAuthorizationCodeValueOrAccessTokenValueOrRefreshTokenValueOrOidcIdTokenValueOrUserCodeValueOrDeviceCodeValue(
    state: String,
    authorizationCode: String,
    accessToken: String,
    refreshToken: String,
    idToken: String,
    userCode: String,
    deviceCode: String,
  ): Authorization?
}

interface AuthorizationConsentRepository :
  JpaRepository<AuthorizationConsent, AuthorizationConsent.Key> {
  fun deleteByPrincipalNameIn(principalNames: Collection<String>)
}

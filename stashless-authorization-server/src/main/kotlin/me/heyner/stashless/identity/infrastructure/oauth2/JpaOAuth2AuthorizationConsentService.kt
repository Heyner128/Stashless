package me.heyner.stashless.identity.infrastructure.oauth2

import org.springframework.dao.DataRetrievalFailureException
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.server.authorization.OAuth2AuthorizationConsent
import org.springframework.security.oauth2.server.authorization.OAuth2AuthorizationConsentService
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.stereotype.Component
import org.springframework.util.StringUtils

@Component
class JpaOAuth2AuthorizationConsentService(
  private val consentRepository: AuthorizationConsentRepository,
  private val registeredClientRepository: RegisteredClientRepository,
) : OAuth2AuthorizationConsentService {

  override fun save(authorizationConsent: OAuth2AuthorizationConsent) {
    consentRepository.save(
      AuthorizationConsent(
        registeredClientId = authorizationConsent.registeredClientId,
        principalName = authorizationConsent.principalName,
        authorities = authorizationConsent.authorities.joinToString(",") { it.authority!! },
      )
    )
  }

  override fun remove(authorizationConsent: OAuth2AuthorizationConsent) {
    consentRepository.deleteById(
      AuthorizationConsent.Key(
        authorizationConsent.registeredClientId,
        authorizationConsent.principalName,
      )
    )
  }

  override fun findById(registeredClientId: String, principalName: String) =
    consentRepository
      .findByIdOrNull(AuthorizationConsent.Key(registeredClientId, principalName))
      ?.let(::toObject)

  private fun toObject(consent: AuthorizationConsent): OAuth2AuthorizationConsent {
    registeredClientRepository.findById(consent.registeredClientId)
      ?: throw DataRetrievalFailureException(
        "The RegisteredClient with id '${consent.registeredClientId}' was not found."
      )
    return OAuth2AuthorizationConsent.withId(consent.registeredClientId, consent.principalName)
      .apply {
        StringUtils.commaDelimitedListToSet(consent.authorities).forEach {
          authority(SimpleGrantedAuthority(it))
        }
      }
      .build()
  }
}

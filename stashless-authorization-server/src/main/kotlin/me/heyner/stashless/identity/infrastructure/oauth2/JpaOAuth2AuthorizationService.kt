package me.heyner.stashless.identity.infrastructure.oauth2

import java.time.Instant
import org.springframework.dao.DataRetrievalFailureException
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.OAuth2AccessToken
import org.springframework.security.oauth2.core.OAuth2DeviceCode
import org.springframework.security.oauth2.core.OAuth2RefreshToken
import org.springframework.security.oauth2.core.OAuth2Token
import org.springframework.security.oauth2.core.OAuth2UserCode
import org.springframework.security.oauth2.core.endpoint.OAuth2ParameterNames
import org.springframework.security.oauth2.core.oidc.OidcIdToken
import org.springframework.security.oauth2.core.oidc.endpoint.OidcParameterNames
import org.springframework.security.oauth2.server.authorization.OAuth2Authorization
import org.springframework.security.oauth2.server.authorization.OAuth2AuthorizationCode
import org.springframework.security.oauth2.server.authorization.OAuth2AuthorizationService
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.stereotype.Component
import org.springframework.util.StringUtils

// ponytail: token lookups have no indexes; add (hash) indexes on the *_value columns if the
// oauth2_authorization table grows large.
@Component
class JpaOAuth2AuthorizationService(
  private val authorizationRepository: AuthorizationRepository,
  private val registeredClientRepository: RegisteredClientRepository,
) : OAuth2AuthorizationService {

  override fun save(authorization: OAuth2Authorization) {
    authorizationRepository.save(toEntity(authorization))
  }

  override fun remove(authorization: OAuth2Authorization) {
    authorizationRepository.deleteById(authorization.id)
  }

  override fun findById(id: String): OAuth2Authorization? =
    authorizationRepository.findByIdOrNull(id)?.let(::toObject)

  override fun findByToken(token: String, tokenType: OAuth2TokenType?): OAuth2Authorization? =
    when (tokenType?.value) {
      null ->
        authorizationRepository
          .findByStateOrAuthorizationCodeValueOrAccessTokenValueOrRefreshTokenValueOrOidcIdTokenValueOrUserCodeValueOrDeviceCodeValue(
            token,
            token,
            token,
            token,
            token,
            token,
            token,
          )
      OAuth2ParameterNames.STATE -> authorizationRepository.findByState(token)
      OAuth2ParameterNames.CODE -> authorizationRepository.findByAuthorizationCodeValue(token)
      OAuth2ParameterNames.ACCESS_TOKEN -> authorizationRepository.findByAccessTokenValue(token)
      OAuth2ParameterNames.REFRESH_TOKEN -> authorizationRepository.findByRefreshTokenValue(token)
      OidcParameterNames.ID_TOKEN -> authorizationRepository.findByOidcIdTokenValue(token)
      OAuth2ParameterNames.USER_CODE -> authorizationRepository.findByUserCodeValue(token)
      OAuth2ParameterNames.DEVICE_CODE -> authorizationRepository.findByDeviceCodeValue(token)
      else -> null
    }?.let(::toObject)

  private fun toObject(entity: Authorization): OAuth2Authorization {
    val registeredClient =
      registeredClientRepository.findById(entity.registeredClientId)
        ?: throw DataRetrievalFailureException(
          "The RegisteredClient with id '${entity.registeredClientId}' was not found."
        )
    val builder =
      OAuth2Authorization.withRegisteredClient(registeredClient)
        .id(entity.id)
        .principalName(entity.principalName)
        .authorizationGrantType(AuthorizationGrantType(entity.authorizationGrantType))
        .authorizedScopes(StringUtils.commaDelimitedListToSet(entity.authorizedScopes))
        .attributes { it.putAll(SecurityJson.read(entity.attributes)) }
    entity.state?.let { builder.attribute(OAuth2ParameterNames.STATE, it) }

    entity.authorizationCodeValue?.let {
      builder.token(
        OAuth2AuthorizationCode(
          it,
          entity.authorizationCodeIssuedAt!!,
          entity.authorizationCodeExpiresAt!!,
        ),
        metadata(entity.authorizationCodeMetadata),
      )
    }
    entity.accessTokenValue?.let {
      val type =
        if (OAuth2AccessToken.TokenType.DPOP.value.equals(entity.accessTokenType, true))
          OAuth2AccessToken.TokenType.DPOP
        else OAuth2AccessToken.TokenType.BEARER
      builder.token(
        OAuth2AccessToken(
          type,
          it,
          entity.accessTokenIssuedAt,
          entity.accessTokenExpiresAt,
          StringUtils.commaDelimitedListToSet(entity.accessTokenScopes),
        ),
        metadata(entity.accessTokenMetadata),
      )
    }
    entity.refreshTokenValue?.let {
      builder.token(
        OAuth2RefreshToken(it, entity.refreshTokenIssuedAt, entity.refreshTokenExpiresAt),
        metadata(entity.refreshTokenMetadata),
      )
    }
    entity.oidcIdTokenValue?.let {
      builder.token(
        OidcIdToken(
          it,
          entity.oidcIdTokenIssuedAt,
          entity.oidcIdTokenExpiresAt,
          SecurityJson.read(entity.oidcIdTokenClaims),
        ),
        metadata(entity.oidcIdTokenMetadata),
      )
    }
    entity.userCodeValue?.let {
      builder.token(
        OAuth2UserCode(it, entity.userCodeIssuedAt!!, entity.userCodeExpiresAt!!),
        metadata(entity.userCodeMetadata),
      )
    }
    entity.deviceCodeValue?.let {
      builder.token(
        OAuth2DeviceCode(it, entity.deviceCodeIssuedAt!!, entity.deviceCodeExpiresAt!!),
        metadata(entity.deviceCodeMetadata),
      )
    }
    return builder.build()
  }

  private fun metadata(json: String?): (MutableMap<String, Any>) -> Unit = {
    it.putAll(SecurityJson.read(json))
  }

  private fun toEntity(authorization: OAuth2Authorization): Authorization {
    val entity =
      Authorization(
        id = authorization.id,
        registeredClientId = authorization.registeredClientId,
        principalName = authorization.principalName,
        authorizationGrantType = authorization.authorizationGrantType.value,
        authorizedScopes = authorization.authorizedScopes.joinToString(","),
        attributes = SecurityJson.write(authorization.attributes),
        state = authorization.getAttribute<String>(OAuth2ParameterNames.STATE),
      )
    authorization.getToken(OAuth2AuthorizationCode::class.java).values { v, i, e, m ->
      entity.authorizationCodeValue = v
      entity.authorizationCodeIssuedAt = i
      entity.authorizationCodeExpiresAt = e
      entity.authorizationCodeMetadata = m
    }
    authorization.getToken(OAuth2AccessToken::class.java)?.let { accessToken ->
      accessToken.values { v, i, e, m ->
        entity.accessTokenValue = v
        entity.accessTokenIssuedAt = i
        entity.accessTokenExpiresAt = e
        entity.accessTokenMetadata = m
      }
      entity.accessTokenType = accessToken.token.tokenType.value
      entity.accessTokenScopes = accessToken.token.scopes.joinToString(",")
    }
    authorization.getToken(OAuth2RefreshToken::class.java).values { v, i, e, m ->
      entity.refreshTokenValue = v
      entity.refreshTokenIssuedAt = i
      entity.refreshTokenExpiresAt = e
      entity.refreshTokenMetadata = m
    }
    authorization.getToken(OidcIdToken::class.java)?.let { idToken ->
      idToken.values { v, i, e, m ->
        entity.oidcIdTokenValue = v
        entity.oidcIdTokenIssuedAt = i
        entity.oidcIdTokenExpiresAt = e
        entity.oidcIdTokenMetadata = m
      }
      entity.oidcIdTokenClaims = idToken.claims?.let(SecurityJson::write)
    }
    authorization.getToken(OAuth2UserCode::class.java).values { v, i, e, m ->
      entity.userCodeValue = v
      entity.userCodeIssuedAt = i
      entity.userCodeExpiresAt = e
      entity.userCodeMetadata = m
    }
    authorization.getToken(OAuth2DeviceCode::class.java).values { v, i, e, m ->
      entity.deviceCodeValue = v
      entity.deviceCodeIssuedAt = i
      entity.deviceCodeExpiresAt = e
      entity.deviceCodeMetadata = m
    }
    return entity
  }

  private inline fun <T : OAuth2Token> OAuth2Authorization.Token<T>?.values(
    set: (String, Instant?, Instant?, String) -> Unit
  ) {
    if (this != null)
      set(token.tokenValue, token.issuedAt, token.expiresAt, SecurityJson.write(metadata))
  }
}

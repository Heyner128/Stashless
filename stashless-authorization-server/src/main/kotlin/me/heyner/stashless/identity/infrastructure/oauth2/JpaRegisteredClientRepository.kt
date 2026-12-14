package me.heyner.stashless.identity.infrastructure.oauth2

import java.time.Instant
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings
import org.springframework.security.oauth2.server.authorization.settings.TokenSettings
import org.springframework.stereotype.Component
import org.springframework.util.StringUtils

@Component
class JpaRegisteredClientRepository(private val clientRepository: ClientRepository) :
  RegisteredClientRepository {

  override fun save(registeredClient: RegisteredClient) {
    clientRepository.save(toEntity(registeredClient))
  }

  override fun findById(id: String): RegisteredClient? =
    clientRepository.findByIdOrNull(id)?.let(::toObject)

  override fun findByClientId(clientId: String): RegisteredClient? =
    clientRepository.findByClientId(clientId)?.let(::toObject)

  private fun toObject(client: Client): RegisteredClient =
    RegisteredClient.withId(client.id)
      .clientId(client.clientId)
      .apply {
        client.clientIdIssuedAt?.let { clientIdIssuedAt(it) }
        client.clientSecret?.let { clientSecret(it) }
        client.clientSecretExpiresAt?.let { clientSecretExpiresAt(it) }
      }
      .clientName(client.clientName)
      .clientAuthenticationMethods { methods ->
        split(client.clientAuthenticationMethods).forEach {
          methods.add(ClientAuthenticationMethod(it))
        }
      }
      .authorizationGrantTypes { types ->
        split(client.authorizationGrantTypes).forEach { types.add(AuthorizationGrantType(it)) }
      }
      .redirectUris { it.addAll(split(client.redirectUris)) }
      .postLogoutRedirectUris { it.addAll(split(client.postLogoutRedirectUris)) }
      .scopes { it.addAll(split(client.scopes)) }
      .clientSettings(ClientSettings.withSettings(SecurityJson.read(client.clientSettings)).build())
      .tokenSettings(TokenSettings.withSettings(SecurityJson.read(client.tokenSettings)).build())
      .build()

  private fun toEntity(registeredClient: RegisteredClient) =
    Client(
      id = registeredClient.id,
      clientId = registeredClient.clientId,
      // Clients from configuration carry none; keep the first registration time across restarts.
      clientIdIssuedAt =
        registeredClient.clientIdIssuedAt
          ?: clientRepository.findByIdOrNull(registeredClient.id)?.clientIdIssuedAt
          ?: Instant.now(),
      clientSecret = registeredClient.clientSecret,
      clientSecretExpiresAt = registeredClient.clientSecretExpiresAt,
      clientName = registeredClient.clientName,
      clientAuthenticationMethods =
        join(registeredClient.clientAuthenticationMethods.map { it.value }),
      authorizationGrantTypes = join(registeredClient.authorizationGrantTypes.map { it.value }),
      redirectUris = join(registeredClient.redirectUris),
      postLogoutRedirectUris = join(registeredClient.postLogoutRedirectUris),
      scopes = join(registeredClient.scopes),
      clientSettings = SecurityJson.write(registeredClient.clientSettings.settings),
      tokenSettings = SecurityJson.write(registeredClient.tokenSettings.settings),
    )

  private fun split(value: String?): Set<String> = StringUtils.commaDelimitedListToSet(value)

  private fun join(values: Collection<String>): String = values.joinToString(",")
}

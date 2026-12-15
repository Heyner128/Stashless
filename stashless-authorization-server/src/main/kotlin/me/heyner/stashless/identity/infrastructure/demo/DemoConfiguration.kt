package me.heyner.stashless.identity.infrastructure.demo

import me.heyner.stashless.identity.application.DemoAccountService
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.identity.infrastructure.oauth2.AuthorizationConsentRepository
import me.heyner.stashless.identity.infrastructure.oauth2.AuthorizationRepository
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.scheduling.annotation.EnableScheduling
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.security.core.Authentication
import org.springframework.security.oauth2.core.oidc.endpoint.OidcParameterNames
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenCustomizer
import org.springframework.transaction.annotation.Transactional

@Configuration
@EnableScheduling
class DemoConfiguration(
  private val demoAccountService: DemoAccountService,
  private val authorizationRepository: AuthorizationRepository,
  private val consentRepository: AuthorizationConsentRepository,
) {

  /**
   * Tells the SPA, in the ID token, that the account is a demo and when it is deleted. An ISO-8601
   * string: the stored authorization only reads back allow-listed types, and Nimbus can't encode an
   * Instant.
   */
  @Bean
  fun demoClaimCustomizer(
    userRepository: UserRepository
  ): OAuth2TokenCustomizer<JwtEncodingContext> = OAuth2TokenCustomizer { context ->
    if (context.tokenType.value == OidcParameterNames.ID_TOKEN) {
      context
        .getPrincipal<Authentication>()
        ?.let { userRepository.findByUsername(it.name) }
        ?.demoExpiresAt
        ?.let { context.claims.claim(DEMO_EXPIRES_AT_CLAIM, it.toString()) }
    }
  }

  /** Deletes expired demo accounts, their data and their sign-ins. */
  @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT1H")
  @Transactional
  fun deleteExpiredDemoAccounts() {
    val usernames = demoAccountService.deleteExpired()
    if (usernames.isNotEmpty()) {
      authorizationRepository.deleteByPrincipalNameIn(usernames)
      consentRepository.deleteByPrincipalNameIn(usernames)
    }
  }

  companion object {
    const val DEMO_EXPIRES_AT_CLAIM = "demo_expires_at"
  }
}

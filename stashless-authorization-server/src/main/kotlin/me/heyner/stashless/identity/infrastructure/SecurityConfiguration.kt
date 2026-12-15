package me.heyner.stashless.identity.infrastructure

import me.heyner.stashless.shared.infrastructure.SUPPORTED_LANGUAGES
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.security.oauth2.server.authorization.autoconfigure.servlet.OAuth2AuthorizationServerProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint
import org.springframework.security.web.util.matcher.MediaTypeRequestMatcher

@Configuration
@EnableWebSecurity
class SecurityConfiguration(properties: OAuth2AuthorizationServerProperties) {

  private val propertiesMapper = OAuth2AuthorizationServerPropertiesMapper(properties)

  @Bean
  @Order(1)
  fun authorizationServerSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
    return http
      .cors(Customizer.withDefaults())
      .oauth2AuthorizationServer { authorizationServer ->
        http.securityMatcher(authorizationServer.endpointsMatcher)
        authorizationServer.oidc(Customizer.withDefaults())
      }
      .authorizeHttpRequests { it.anyRequest().authenticated() }
      .exceptionHandling {
        it.defaultAuthenticationEntryPointFor(
          LoginUrlAuthenticationEntryPoint("/login"),
          MediaTypeRequestMatcher(MediaType.TEXT_HTML),
        )
      }
      .build()
  }

  /**
   * The SPA's calls to /users carry the access token this server issued (no session), and a user
   * can only read or change their own account. Signing up is open.
   */
  @Bean
  @Order(2)
  fun usersSecurityFilterChain(http: HttpSecurity): SecurityFilterChain =
    http
      .securityMatcher("/users/**")
      .authorizeHttpRequests { authorize ->
        authorize
          .requestMatchers(HttpMethod.POST, "/users")
          .permitAll()
          .requestMatchers("/users/{username}")
          .hasVariable("username")
          .equalTo { it.name }
          .anyRequest()
          .denyAll()
      }
      .cors(Customizer.withDefaults())
      .csrf { it.disable() }
      .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
      .oauth2ResourceServer { it.jwt(Customizer.withDefaults()) }
      .build()

  @Bean
  @Order(3)
  fun defaultSecurityFilterChain(
    http: HttpSecurity,
    // The SPA: the registered client's redirect URI.
    @Value(
      "\${spring.security.oauth2.authorizationserver.client.stashless.registration.redirect-uris[0]:/}"
    )
    frontendUrl: String,
  ): SecurityFilterChain =
    http
      .authorizeHttpRequests { authorize ->
        authorize
          .requestMatchers("/signup")
          .permitAll()
          // Otherwise error responses (e.g. 400 on invalid signup) become a redirect to /login.
          .requestMatchers("/error")
          .permitAll()
          // The login pages and their assets, one folder per language.
          .requestMatchers(*SUPPORTED_LANGUAGES.map { "/$it/**" }.toTypedArray())
          .permitAll()
          .anyRequest()
          .authenticated()
      }
      .cors(Customizer.withDefaults())
      // TODO configure csrf
      .csrf { it.disable() }
      // Without a saved authorize request (login page opened directly, or the session was lost,
      // e.g. by a restart) go to the SPA, which starts the OIDC flow; "/" here is a 404.
      .formLogin { it.loginPage("/login").defaultSuccessUrl(frontendUrl).permitAll() }
      .build()

  /** Upserts the clients declared under spring.security.oauth2.authorizationserver.client. */
  @Bean
  fun registerConfiguredClients(repository: RegisteredClientRepository) = ApplicationRunner {
    propertiesMapper.asRegisteredClients().forEach(repository::save)
  }
}

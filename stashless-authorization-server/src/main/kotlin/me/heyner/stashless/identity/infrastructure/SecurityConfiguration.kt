package me.heyner.stashless.identity.infrastructure

import org.springframework.boot.autoconfigure.security.oauth2.server.servlet.OAuth2AuthorizationServerProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.oauth2.server.authorization.client.JdbcRegisteredClientRepository
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository
import org.springframework.security.oauth2.server.authorization.config.annotation.web.configurers.OAuth2AuthorizationServerConfigurer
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
    val authorizationServerConfigurer = OAuth2AuthorizationServerConfigurer.authorizationServer()
    return http
      .cors(Customizer.withDefaults())
      .securityMatcher(authorizationServerConfigurer.endpointsMatcher)
      .with(authorizationServerConfigurer) { it.oidc(Customizer.withDefaults()) }
      .authorizeHttpRequests { it.anyRequest().authenticated() }
      .exceptionHandling {
        it.defaultAuthenticationEntryPointFor(
          LoginUrlAuthenticationEntryPoint("/login"),
          MediaTypeRequestMatcher(MediaType.TEXT_HTML),
        )
      }
      .build()
  }

  @Bean
  @Order(2)
  fun defaultSecurityFilterChain(http: HttpSecurity): SecurityFilterChain =
    http
      .authorizeHttpRequests { authorize ->
        authorize
          .requestMatchers(HttpMethod.POST, "/users")
          .permitAll()
          .requestMatchers(HttpMethod.POST, "/users/login")
          .permitAll()
          .requestMatchers("/signup")
          .permitAll()
          .requestMatchers(
            null as HttpMethod?,
            "/{filename:.*\\.css|.*\\.ico|.*\\.svg|.*\\.webp|.*\\.js|.*\\.js.map|.*\\.css.map|.*\\.woff|.*\\.woff2|.*\\.png}",
          )
          .permitAll()
          .anyRequest()
          .authenticated()
      }
      .cors(Customizer.withDefaults())
      // TODO configure csrf
      .csrf { it.disable() }
      .formLogin { it.loginPage("/login").permitAll() }
      .build()

  @Bean
  fun registeredClientRepository(jdbcTemplate: JdbcTemplate): RegisteredClientRepository {
    val registeredClients = propertiesMapper.asRegisteredClients()
    // TODO change for JPA implementation to avoid duplicating spring code
    val registeredClientRepository = JdbcRegisteredClientRepository(jdbcTemplate)
    registeredClients.forEach { registeredClientRepository.save(it) }
    return registeredClientRepository
  }
}

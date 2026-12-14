package me.heyner.stashless.shared.infrastructure

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.Ordered
import org.springframework.core.annotation.Order
import org.springframework.http.HttpMethod
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.web.SecurityFilterChain

@Configuration
@EnableWebSecurity
class CoreSecurityConfiguration {

  @Bean fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()

  @Bean
  @Order(Ordered.HIGHEST_PRECEDENCE)
  fun coreSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
    val endpointsPatterns =
      arrayOf("/actuator/**", "/swagger-ui.html", "/v3/api-docs/**", "/swagger-ui/**")

    http
      .cors(Customizer.withDefaults())
      .securityMatcher(*endpointsPatterns)
      .authorizeHttpRequests { auth ->
        auth
          .requestMatchers(HttpMethod.GET, endpointsPatterns[0])
          .permitAll()
          .requestMatchers(
            HttpMethod.GET,
            *endpointsPatterns.copyOfRange(1, endpointsPatterns.size),
          )
          .permitAll()
      }

    return http.build()
  }
}

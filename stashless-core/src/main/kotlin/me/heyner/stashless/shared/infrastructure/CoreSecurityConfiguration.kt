package me.heyner.stashless.shared.infrastructure

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.Ordered
import org.springframework.core.annotation.Order
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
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
    // API docs are only served in development (springdoc is disabled otherwise).
    val docs = arrayOf("/swagger-ui.html", "/v3/api-docs/**", "/swagger-ui/**")

    http
      .securityMatcher("/actuator/**", *docs)
      .authorizeHttpRequests { auth ->
        auth
          // The containers' health checks; only "health" is exposed, without details.
          .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**")
          .permitAll()
          .requestMatchers(HttpMethod.GET, *docs)
          .permitAll()
          .anyRequest()
          .denyAll()
      }
      .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }

    return http.build()
  }
}

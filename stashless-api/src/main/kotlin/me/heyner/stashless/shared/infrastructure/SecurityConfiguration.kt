package me.heyner.stashless.shared.infrastructure

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain

@Configuration
@EnableWebSecurity
class SecurityConfiguration {
  @Bean
  fun defaultSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
    http
      .cors(Customizer.withDefaults())
      // Stateless: every request carries a bearer token, never a cookie, so there's nothing for a
      // cross-site request to ride on (Spring's guidance for token-only APIs).
      .csrf { it.disable() }
      .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
      .authorizeHttpRequests { auth ->
        auth
          .requestMatchers(null as HttpMethod?, "/users/{username}/**")
          .hasVariable("username")
          .equalTo { it.name }
          .requestMatchers("/error")
          .permitAll()
          .anyRequest()
          .denyAll()
      }
      .oauth2ResourceServer { it.jwt(Customizer.withDefaults()) }

    return http.build()
  }
}

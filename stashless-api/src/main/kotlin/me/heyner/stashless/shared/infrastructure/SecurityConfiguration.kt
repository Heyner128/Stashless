package me.heyner.stashless.shared.infrastructure

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.web.SecurityFilterChain

@Configuration
@EnableWebSecurity
class SecurityConfiguration {
  @Bean
  fun defaultSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
    http
      .cors(Customizer.withDefaults())
      .csrf { it.disable() }
      .authorizeHttpRequests { auth ->
        auth
          .requestMatchers(null as HttpMethod?, "/users/{username}/**")
          .hasVariable("username")
          .equalTo { it.name }
          .anyRequest()
          .permitAll()
      }
      .oauth2ResourceServer { it.jwt(Customizer.withDefaults()) }

    return http.build()
  }
}

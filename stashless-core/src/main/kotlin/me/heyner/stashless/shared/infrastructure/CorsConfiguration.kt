package me.heyner.stashless.shared.infrastructure

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.cors.CorsConfiguration as SpringCorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource

@Configuration
class CorsConfiguration {

  @Bean
  fun corsConfigurationSource(
    corsProperties: CorsConfigurationProperties
  ): CorsConfigurationSource {
    val configuration =
      SpringCorsConfiguration().apply {
        allowedOrigins = corsProperties.allowedOrigins
        allowedMethods = listOf("GET", "POST", "PUT", "DELETE", "OPTIONS")
        allowedHeaders =
          listOf("Content-Type", "Authorization", "X-Requested-With", "Accept-Language")
        allowCredentials = true
      }
    return UrlBasedCorsConfigurationSource().apply {
      registerCorsConfiguration("/**", configuration)
    }
  }
}

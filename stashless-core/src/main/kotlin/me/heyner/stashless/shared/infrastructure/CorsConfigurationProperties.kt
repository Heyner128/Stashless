package me.heyner.stashless.shared.infrastructure

import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.context.annotation.Configuration

@Configuration
@ConfigurationProperties(prefix = "cors")
class CorsConfigurationProperties {
  var allowedOrigins: List<String> = ArrayList()
}

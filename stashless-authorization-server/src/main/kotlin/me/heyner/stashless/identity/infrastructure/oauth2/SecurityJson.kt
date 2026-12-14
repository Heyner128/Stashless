package me.heyner.stashless.identity.infrastructure.oauth2

import org.springframework.security.jackson.SecurityJacksonModules
import tools.jackson.core.type.TypeReference
import tools.jackson.databind.json.JsonMapper

/** Same allow-listed mapper Spring's JDBC implementations use for their JSON columns. */
internal object SecurityJson {
  private val mapper: JsonMapper =
    JsonMapper.builder()
      .addModules(SecurityJacksonModules.getModules(SecurityJson::class.java.classLoader))
      .build()

  fun read(data: String?): Map<String, Any> =
    if (data.isNullOrEmpty()) emptyMap()
    else mapper.readValue(data, object : TypeReference<Map<String, Any>>() {})

  fun write(data: Map<String, Any?>): String = mapper.writeValueAsString(data)
}

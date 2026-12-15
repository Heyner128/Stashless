package me.heyner.stashless.identity.infrastructure

import me.heyner.stashless.shared.infrastructure.SUPPORTED_LANGUAGES
import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer

/** The login pages: one Angular build per language, in `static/<code>/`. */
@Configuration
class WebLoginStaticResourceConfiguration : WebMvcConfigurer {
  override fun addResourceHandlers(registry: ResourceHandlerRegistry) {
    SUPPORTED_LANGUAGES.forEach {
      registry.addResourceHandler("/$it/**").addResourceLocations("classpath:/static/$it/")
    }
  }
}

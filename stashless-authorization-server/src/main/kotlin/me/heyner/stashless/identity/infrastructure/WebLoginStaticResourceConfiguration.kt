package me.heyner.stashless.identity.infrastructure

import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer

@Configuration
class WebLoginStaticResourceConfiguration : WebMvcConfigurer {
  override fun addResourceHandlers(registry: ResourceHandlerRegistry) {
    registry
      .addResourceHandler(
        "/{filename:.*\\.css|.*\\.ico|.*\\.svg|.*\\.webp|.*\\.js|.*\\.js.map|.*\\.css.map|.*\\.woff|.*\\.woff2|.*\\.png}"
      )
      .addResourceLocations("classpath:/static/")
  }
}

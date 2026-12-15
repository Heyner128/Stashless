package me.heyner.stashless.shared.infrastructure

import java.util.Locale
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.LocaleResolver
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver

/**
 * Languages Stashless speaks, the first being the default. Messages live in
 * `messages[_<code>].properties`; the Angular apps (web/angular.json `i18n`) list the same codes.
 */
val SUPPORTED_LANGUAGES = listOf("en", "es", "fr")

@Configuration
class LocalizationConfiguration {
  /** The request's language from Accept-Language, English when it asks for none we speak. */
  @Bean
  fun localeResolver(): LocaleResolver =
    AcceptHeaderLocaleResolver().apply {
      supportedLocales = SUPPORTED_LANGUAGES.map(Locale::of)
      setDefaultLocale(Locale.of(SUPPORTED_LANGUAGES[0]))
    }
}

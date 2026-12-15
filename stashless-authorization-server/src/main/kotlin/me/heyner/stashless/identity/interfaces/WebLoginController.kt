package me.heyner.stashless.identity.interfaces

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import me.heyner.stashless.shared.infrastructure.SUPPORTED_LANGUAGES
import org.springframework.core.io.ClassPathResource
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.security.web.csrf.CsrfToken
import org.springframework.stereotype.Controller
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.server.ResponseStatusException
import org.springframework.web.servlet.LocaleResolver

/**
 * Serves the Angular login/signup pages. `/login` and `/signup` (where Spring Security sends
 * people) redirect to the page in the browser's language (English if it isn't one we speak), under
 * the base URL of that language's build.
 */
@Controller
class WebLoginController(private val localeResolver: LocaleResolver) {
  @GetMapping("/login", "/signup")
  fun localized(request: HttpServletRequest): String {
    val language = localeResolver.resolveLocale(request).language
    val query = request.queryString?.let { "?$it" } ?: ""
    return "redirect:/$language${request.servletPath}$query"
  }

  /** Also issues the XSRF-TOKEN cookie (tokens are created lazily) that the page posts back. */
  @GetMapping("/{language}/login", "/{language}/signup")
  fun page(@PathVariable language: String, csrfToken: CsrfToken, response: HttpServletResponse) {
    if (language !in SUPPORTED_LANGUAGES) throw ResponseStatusException(HttpStatus.NOT_FOUND)
    csrfToken.token
    val htmlFile = ClassPathResource("static/$language/login.html")
    response.contentType = MediaType.TEXT_HTML_VALUE
    htmlFile.inputStream.use { input -> response.outputStream.use { input.transferTo(it) } }
    response.flushBuffer()
  }
}

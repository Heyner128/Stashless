package me.heyner.stashless.identity.interfaces

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import java.time.Instant
import me.heyner.stashless.identity.application.DemoAccountService
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.infrastructure.demo.DemoCookies
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.ResponseEntity
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.authority.FactorGrantedAuthority
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import org.springframework.security.web.savedrequest.HttpSessionRequestCache
import org.springframework.web.bind.annotation.CookieValue
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

/**
 * Signs a visitor into their demo account, creating one (with sample data) the first time. The
 * login page calls it with `auto` as soon as it opens, which does nothing once the visitor has
 * logged in with a real account or logged out; its "Try the demo" button calls it without.
 */
@RestController
class DemoController(
  private val demoAccountService: DemoAccountService,
  private val userService: UserService,
  @Value(
    "\${spring.security.oauth2.authorizationserver.client.stashless.registration.redirect-uris[0]:/}"
  )
  private val frontendUrl: String,
  @Value("\${stashless.demo.enabled:true}") private val enabled: Boolean,
) {
  private val securityContextRepository = HttpSessionSecurityContextRepository()
  private val requestCache = HttpSessionRequestCache()

  /** @return where to go next: the authorize request that led to the login page, or the SPA */
  @PostMapping("/demo")
  fun demo(
    @RequestParam(defaultValue = "false") auto: Boolean,
    @CookieValue(DemoCookies.DEMO, required = false) token: String?,
    @CookieValue(DemoCookies.AUTO_DEMO, required = false) autoDemo: String?,
    request: HttpServletRequest,
    response: HttpServletResponse,
  ): ResponseEntity<Map<String, String>> {
    // The login page reads the 404 as "no demo here" and hides its button.
    if (!enabled) return ResponseEntity.notFound().build()
    if (auto && autoDemo == "off") return ResponseEntity.noContent().build()

    val demo = demoAccountService.findOrCreate(token)
    demo.newToken?.let { DemoCookies.rememberDemo(request, response, it) }
    if (autoDemo != null) DemoCookies.enableAutoDemo(request, response)

    val user = userService.loadUserByUsername(demo.user.username)
    val context = SecurityContextHolder.getContextHolderStrategy().createEmptyContext()
    // Like form login's password factor, the factor's time becomes the ID token's auth_time.
    val factor = FactorGrantedAuthority.withAuthority("FACTOR_DEMO").issuedAt(Instant.now()).build()
    context.authentication =
      UsernamePasswordAuthenticationToken.authenticated(user, null, user.authorities + factor)
    request.getSession(true)
    request.changeSessionId()
    SecurityContextHolder.getContextHolderStrategy().context = context
    securityContextRepository.saveContext(context, request, response)

    val redirect = requestCache.getRequest(request, response)?.redirectUrl ?: frontendUrl
    return ResponseEntity.ok(mapOf("redirect" to redirect))
  }
}

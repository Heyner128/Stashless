package me.heyner.stashless.identity.infrastructure.demo

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import java.time.Duration
import me.heyner.stashless.identity.domain.User
import org.springframework.http.HttpHeaders
import org.springframework.http.ResponseCookie

/**
 * The visitor's demo state, kept in two cookies on the auth server's path:
 * - [DEMO]: the token that brings back the visitor's demo account;
 * - [AUTO_DEMO] = `off`: they logged in with a real account, or logged out, so the login page no
 *   longer opens the demo by itself.
 */
object DemoCookies {
  const val DEMO = "stashless_demo"
  const val AUTO_DEMO = "stashless_auto_demo"

  fun rememberDemo(request: HttpServletRequest, response: HttpServletResponse, token: String) =
    set(request, response, DEMO, token, User.DEMO_LIFETIME)

  fun disableAutoDemo(request: HttpServletRequest, response: HttpServletResponse) =
    set(request, response, AUTO_DEMO, "off", Duration.ofDays(365))

  fun enableAutoDemo(request: HttpServletRequest, response: HttpServletResponse) =
    set(request, response, AUTO_DEMO, "", Duration.ZERO)

  private fun set(
    request: HttpServletRequest,
    response: HttpServletResponse,
    name: String,
    value: String,
    maxAge: Duration,
  ) {
    val cookie =
      ResponseCookie.from(name, value)
        .path(request.contextPath.ifEmpty { "/" })
        .maxAge(maxAge)
        .httpOnly(true)
        .secure(request.isSecure)
        .sameSite("Lax")
        .build()
    response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString())
  }
}

package me.heyner.stashless.identity.interfaces

import jakarta.servlet.http.HttpServletResponse
import org.springframework.core.io.ClassPathResource
import org.springframework.http.MediaType
import org.springframework.stereotype.Controller
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping

@Controller
@RequestMapping("/login", "/signup")
class WebLoginController {
  @GetMapping
  fun login(response: HttpServletResponse) {
    val htmlFile = ClassPathResource("static/login.html")
    response.contentType = MediaType.TEXT_HTML_VALUE
    htmlFile.inputStream.use { input -> response.outputStream.use { input.transferTo(it) } }
    response.flushBuffer()
  }
}

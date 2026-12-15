package me.heyner.stashless.security

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

/** What anyone on the internet can reach through the proxy: only the health check. */
@SpringBootTest
@AutoConfigureMockMvc
class ExposureTests {
  @Autowired lateinit var mvc: MockMvc

  @Test
  fun `only the health endpoint of actuator is public`() {
    mvc.perform(get("/actuator/health")).andExpect(status().isOk())
    for (path in listOf("/actuator/env", "/actuator/heapdump", "/actuator/beans", "/actuator")) {
      mvc.perform(get(path)).andExpect(status().isForbidden())
    }
  }

  @Test
  fun `paths outside a user's data are denied`() {
    mvc.perform(get("/anything")).andExpect(status().isUnauthorized())
    mvc.perform(get("/users/someone/products")).andExpect(status().isUnauthorized())
  }
}

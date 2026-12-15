package me.heyner.stashless.demo

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

@SpringBootTest(properties = ["stashless.demo.enabled=false"])
@AutoConfigureMockMvc
class DemoDisabledTests {

  @Autowired lateinit var mvc: MockMvc

  @Test
  fun `with the demo turned off, no demo account is opened`() {
    mvc.perform(post("/demo").with(csrf()).param("auto", "true")).andExpect(status().isNotFound)
    mvc.perform(post("/demo").with(csrf())).andExpect(status().isNotFound)
  }
}

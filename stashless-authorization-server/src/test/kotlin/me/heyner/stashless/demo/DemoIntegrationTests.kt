package me.heyner.stashless.demo

import jakarta.servlet.http.Cookie
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.DemoAccountService
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.identity.infrastructure.demo.DemoCookies
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.core.context.SecurityContext
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.MvcResult
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class DemoIntegrationTests {

  @Autowired lateinit var mvc: MockMvc
  @Autowired lateinit var demoAccountService: DemoAccountService
  @Autowired lateinit var userRepository: UserRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository
  @Autowired lateinit var jdbc: JdbcTemplate

  @BeforeEach
  fun setUp() {
    movementRepository.deleteAll()
    inventoryRepository.deleteAll()
    skuRepository.deleteAll()
    optionRepository.deleteAll()
    productRepository.deleteAll()
    userRepository.deleteAll()
  }

  private fun demo(vararg cookies: Cookie, auto: Boolean = true): MvcResult =
    mvc
      .perform(
        post("/demo").with(csrf()).apply {
          if (auto) param("auto", "true")
          if (cookies.isNotEmpty()) cookie(*cookies)
        }
      )
      .andReturn()

  private fun signedInUser(result: MvcResult): String? =
    (result.request.session?.getAttribute(
        HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY
      ) as SecurityContext?)
      ?.authentication
      ?.name

  @Test
  fun `a first visit gets a new demo account with sample data and is signed in`() {
    val result = demo()

    assertEquals(200, result.response.status)
    val username = signedInUser(result)!!
    assertTrue(username.startsWith("demo-"))
    val user = userRepository.findByUsername(username)!!
    assertTrue(user.isDemo)
    assertEquals(16, productRepository.findByUserId(user.id!!).size)
    assertEquals(2, inventoryRepository.findByUserId(user.id!!).size)
    assertNotNull(result.response.getCookie(DemoCookies.DEMO)?.value)
  }

  @Test
  fun `a demo's sample history ends at the stocked quantities`() {
    val user = userRepository.findByUsername(signedInUser(demo())!!)!!
    val history = movementRepository.findAll()
    assertTrue(history.size > 20)
    assertTrue(history.all { it.userId == user.id && it.createdBy == user.username })
    inventoryRepository.findByUserId(user.id!!).forEach { inventory ->
      inventory.items.forEach { (skuId, item) ->
        val quantity = item.quantity
        val own = history.filter { it.inventoryId == inventory.id && it.skuId == skuId }
        assertEquals(quantity, own.maxBy { it.createdAt }.quantityAfter)
        assertEquals(quantity, own.sumOf { it.change })
      }
    }
  }

  @Test
  fun `the demo cookie brings back the same account`() {
    val first = demo()
    val token = first.response.getCookie(DemoCookies.DEMO)!!.value

    val second = demo(Cookie(DemoCookies.DEMO, token))

    assertEquals(signedInUser(first), signedInUser(second))
    assertNull(second.response.getCookie(DemoCookies.DEMO))
    assertEquals(1, userRepository.count())
  }

  @Test
  fun `after logging out or in with a real account the demo doesn't open by itself`() {
    val off = Cookie(DemoCookies.AUTO_DEMO, "off")

    val auto = demo(off)
    assertEquals(204, auto.response.status)
    assertNull(signedInUser(auto))

    val tried = demo(off, auto = false)
    assertNotNull(signedInUser(tried))
    assertEquals(0, tried.response.getCookie(DemoCookies.AUTO_DEMO)!!.maxAge)
  }

  @Test
  fun `expired demo accounts are deleted with their data`() {
    val expired = signedInUser(demo())!!
    val current = signedInUser(demo())!!
    jdbc.update(
      "UPDATE application_user SET demo_expires_at = now() - interval '1 minute' WHERE username = ?",
      expired,
    )

    assertEquals(listOf(expired), demoAccountService.deleteExpired())

    assertNull(userRepository.findByUsername(expired))
    val kept = userRepository.findByUsername(current)!!
    assertEquals(16, productRepository.count())
    assertEquals(16, productRepository.findByUserId(kept.id!!).size)
    assertEquals(2, inventoryRepository.count())
    assertTrue(movementRepository.findAll().all { it.userId == kept.id })
  }

  @Test
  fun `the demo needs a CSRF token, as it signs in with the session cookie`() {
    mvc.perform(post("/demo").param("auto", "true")).andExpect(status().isForbidden())
    assertEquals(0, userRepository.count())
  }

  @Test
  fun `a demo account can't be changed`() {
    val username = signedInUser(demo())!!

    mvc
      .perform(
        put("/users/$username")
          .with(jwt().jwt { it.subject(username) })
          .contentType(MediaType.APPLICATION_JSON)
          .content("""{"username":"$username","email":"me@example.com"}""")
      )
      .andExpect(status().isForbidden())
      .andExpect(jsonPath("$.detail").exists())
  }
}

package me.heyner.stashless.inventory

import java.math.BigDecimal
import java.time.Instant
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.domain.User
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.application.LowStockEmailService
import me.heyner.stashless.inventory.domain.Inventory
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.Mockito.times
import org.mockito.Mockito.verify
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.mail.SimpleMailMessage
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.test.context.bean.override.mockito.MockitoBean

/** Who gets the daily low-stock email, and what it says. */
@SpringBootTest(
  properties = ["SMTP_FROM=stock@stashless.test", "stashless.frontend-url=https://stashless.test"]
)
class LowStockEmailTests {
  @Autowired lateinit var service: LowStockEmailService
  @Autowired lateinit var userRepository: UserRepository
  @Autowired lateinit var productRepository: ProductRepository
  @Autowired lateinit var optionRepository: OptionRepository
  @Autowired lateinit var skuRepository: SKURepository
  @Autowired lateinit var inventoryRepository: InventoryRepository
  @Autowired lateinit var movementRepository: StockMovementRepository
  @Autowired lateinit var passwordEncoder: PasswordEncoder
  @MockitoBean lateinit var mailSender: JavaMailSender

  @BeforeEach
  fun setUp() {
    movementRepository.deleteAll()
    inventoryRepository.deleteAll()
    skuRepository.deleteAll()
    optionRepository.deleteAll()
    productRepository.deleteAll()
    userRepository.deleteAll()
  }

  /** Saves [user] with a Shop holding [stock]: SKU name → quantity and reorder point. */
  private fun withStock(user: User, stock: Map<String, Pair<Int, Int?>>) {
    val owner = userRepository.save(user)
    val product = productRepository.save(Product(owner.id!!, "Shirt", "", "Acme"))
    val shop = inventoryRepository.save(Inventory(owner.id!!, "Shop", null))
    stock.forEach { (skuName, level) ->
      val sku = skuRepository.save(SKU(product.id!!, skuName, BigDecimal.ONE, 0))
      shop.stock(sku.id!!, skuName, level.first, MovementReason.RECEIVED, owner.username)
      shop.setReorderPoint(sku.id!!, level.second)
    }
    inventoryRepository.save(shop)
  }

  private fun user(name: String) = User("$name@test.com", name, "teeeST@1", passwordEncoder)

  @Test
  fun `each user with low or out-of-stock items gets one email in their language`() {
    withStock(
      user("ana").apply { useLanguage("es") },
      mapOf("SHIRT-M" to (3 to 5), "SHIRT-L" to (0 to null), "SHIRT-S" to (9 to 5)),
    )
    withStock(user("fine"), mapOf("SHIRT-M" to (6 to 5)))
    withStock(user("off").apply { updateProfile(null, null, false) }, mapOf("SHIRT-M" to (0 to 5)))
    withStock(User.demo("hash", Instant.now(), passwordEncoder), mapOf("SHIRT-M" to (0 to 5)))

    assertEquals(1, service.sendAll())

    val captor = ArgumentCaptor.forClass(SimpleMailMessage::class.java)
    verify(mailSender, times(1)).send(captor.capture())
    val email = captor.value
    assertEquals("ana@test.com", email.to!!.single())
    assertEquals("stock@stashless.test", email.from)
    assertEquals("2 artículos necesitan reposición", email.subject)
    assertEquals(
      listOf(
        "Estos artículos están en su punto de pedido o por debajo:",
        "",
        "Shop",
        "- SHIRT-L: sin existencias",
        "- SHIRT-M: 3 en existencia, punto de pedido 5",
        "",
        "Míralos en la página de estado del stock: https://stashless.test/es/",
        "Puedes desactivar este correo en tu perfil.",
      ),
      email.text!!.trimEnd().lines(),
    )
  }
}

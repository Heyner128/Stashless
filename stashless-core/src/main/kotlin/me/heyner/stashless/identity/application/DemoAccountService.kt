package me.heyner.stashless.identity.application

import jakarta.persistence.EntityManager
import java.math.BigDecimal
import java.security.MessageDigest
import java.time.Duration
import java.time.Instant
import java.util.HexFormat
import me.heyner.stashless.catalog.domain.Option
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.domain.User
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.domain.Inventory
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovement
import me.heyner.stashless.inventory.domain.StockMovementRepository
import org.slf4j.LoggerFactory
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/**
 * Demo accounts let visitors try the app without signing up. Each visitor's cookie holds a random
 * token (only its hash is stored) that brings back the same account, with sample data, until it is
 * deleted [User.DEMO_LIFETIME] after it was created.
 */
@Service
class DemoAccountService(
  private val userRepository: UserRepository,
  private val productRepository: ProductRepository,
  private val optionRepository: OptionRepository,
  private val skuRepository: SKURepository,
  private val inventoryRepository: InventoryRepository,
  private val movementRepository: StockMovementRepository,
  private val passwordEncoder: PasswordEncoder,
  private val entityManager: EntityManager,
) {

  /** A demo account and, when it was just created, the token for the visitor's cookie. */
  data class Demo(val user: User, val newToken: String?)

  /** The account [token] points to while it lives, or a new one with sample data. */
  @Transactional
  fun findOrCreate(token: String?): Demo {
    val now = Instant.now()
    token
      ?.let { userRepository.findByDemoTokenHash(hash(it)) }
      ?.takeIf { it.demoExpiresAt!!.isAfter(now) }
      ?.let {
        return Demo(it, null)
      }
    val newToken = User.randomString(32)
    val user = userRepository.save(User.demo(hash(newToken), now, passwordEncoder))
    addSampleData(user, now)
    logger.info("Created demo account {}", user.username)
    return Demo(user, newToken)
  }

  /**
   * Deletes the demo accounts that have expired, with their products and inventories.
   *
   * @return the deleted usernames
   */
  @Transactional
  fun deleteExpired(): List<String> {
    val expired = userRepository.findByDemoExpiresAtBefore(Instant.now())
    if (expired.isEmpty()) return emptyList()
    val ids = expired.map { it.id!! }
    val products = "SELECT product_id FROM product WHERE user_id IN (:ids)"
    // The foreign keys don't cascade: children first.
    listOf(
        "DELETE FROM stock_movement WHERE user_id IN (:ids)",
        "DELETE FROM inventory_items WHERE inventory_id IN " +
          "(SELECT id FROM inventory WHERE user_id IN (:ids))",
        "DELETE FROM inventory WHERE user_id IN (:ids)",
        "DELETE FROM sku_options WHERE sku_id IN (SELECT id FROM sku WHERE product_id IN ($products))",
        "DELETE FROM sku WHERE product_id IN ($products)",
        "DELETE FROM option_value WHERE option_id IN " +
          "(SELECT id FROM option WHERE product_id IN ($products))",
        "DELETE FROM option WHERE product_id IN ($products)",
        "DELETE FROM product WHERE user_id IN (:ids)",
        "DELETE FROM user_authorities WHERE user_id IN (:ids)",
        "DELETE FROM application_user WHERE id IN (:ids)",
      )
      .forEach { entityManager.createNativeQuery(it).setParameter("ids", ids).executeUpdate() }
    logger.info("Deleted {} expired demo accounts", expired.size)
    return expired.map { it.username }
  }

  private fun addSampleData(user: User, now: Instant) {
    val userId = user.id!!
    val shirt =
      productRepository.save(
        Product(userId, "Classic T-shirt", "Organic cotton crew neck", "Northwind")
      )
    val size = optionRepository.save(Option(shirt.id!!, "Size", listOf("S", "M", "L")))
    val colour = optionRepository.save(Option(shirt.id!!, "Colour", listOf("Black", "White")))
    val shirts =
      listOf("S" to "Black", "M" to "Black", "L" to "Black", "M" to "White", "L" to "White").map {
        (s, c) ->
        skuRepository.save(
          SKU(shirt.id!!, "TSHIRT-$s-${c.uppercase()}", BigDecimal("6.50"), 120, reorderPoint = 10)
            .apply {
              select(size, s)
              select(colour, c)
            }
        )
      }

    val mug =
      productRepository.save(Product(userId, "Enamel mug", "350 ml camping mug", "Fieldline"))
    val mugColour = optionRepository.save(Option(mug.id!!, "Colour", listOf("Green", "Cream")))
    val mugs =
      listOf("Green", "Cream").map { c ->
        skuRepository.save(
          SKU(mug.id!!, "MUG-${c.uppercase()}", BigDecimal("3.20"), 150, reorderPoint = 15).apply {
            select(mugColour, c)
          }
        )
      }

    val notebook =
      productRepository.save(Product(userId, "Dot grid notebook", "A5, 120 pages", "Paperhouse"))
    val notebookSku =
      skuRepository.save(
        SKU(notebook.id!!, "NOTEBOOK-A5", BigDecimal("2.80"), 200, reorderPoint = 20)
      )

    val warehouse = inventoryRepository.save(Inventory(userId, "Warehouse", "Main stock"))
    val shop = inventoryRepository.save(Inventory(userId, "Shop", "Front of store"))
    val stock =
      listOf(
        shirts.mapIndexed { i, sku -> Triple(warehouse, sku, 40 + i * 12) },
        mugs.map { Triple(warehouse, it, 60) },
        listOf(
          Triple(warehouse, notebookSku, 150),
          Triple(shop, shirts[1], 6),
          Triple(shop, shirts[3], 3),
          Triple(shop, mugs[0], 12),
          Triple(shop, notebookSku, 0),
        ),
      )
    movementRepository.saveAll(
      stock.flatten().flatMapIndexed { i, (inventory, sku, quantity) ->
        sampleHistory(inventory, sku, quantity, user.username, now, i)
      }
    )
  }

  /**
   * About four weeks of movements for one item: a delivery, then a few counts down that end at
   * [quantity]. Varied by [seed] so the items don't all look alike.
   */
  private fun sampleHistory(
    inventory: Inventory,
    sku: SKU,
    quantity: Int,
    by: String,
    now: Instant,
    seed: Int,
  ): List<StockMovement> {
    val drops = listOf(3 + seed % 4, 2 + seed % 3, 4 + seed % 5)
    val hours = seed * 3L
    var onHand = quantity + drops.sum()
    val received =
      inventory.stock(
        sku.id!!,
        sku.name,
        onHand,
        MovementReason.RECEIVED,
        by,
        now.minus(Duration.ofDays(28)).plus(Duration.ofHours(hours)),
      )
    val adjusted =
      drops.zip(listOf(20L, 12L, 5L)).mapNotNull { (drop, daysAgo) ->
        onHand -= drop
        inventory.stock(
          sku.id!!,
          sku.name,
          onHand,
          MovementReason.ADJUSTED,
          by,
          now.minus(Duration.ofDays(daysAgo)).plus(Duration.ofHours(hours)),
        )
      }
    return listOfNotNull(received) + adjusted
  }

  companion object {
    private val logger = LoggerFactory.getLogger(DemoAccountService::class.java)

    fun hash(token: String): String =
      HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.toByteArray()))
  }
}

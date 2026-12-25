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
          SKU(shirt.id!!, "TSHIRT-$s-${c.uppercase()}", BigDecimal("6.50"), 120).apply {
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
          SKU(mug.id!!, "MUG-${c.uppercase()}", BigDecimal("3.20"), 150).apply {
            select(mugColour, c)
          }
        )
      }

    val notebook =
      productRepository.save(Product(userId, "Dot grid notebook", "A5, 120 pages", "Paperhouse"))
    val notebookSku = skuRepository.save(SKU(notebook.id!!, "NOTEBOOK-A5", BigDecimal("2.80"), 200))

    val warehouse = inventoryRepository.save(Inventory(userId, "Warehouse", "Main stock"))
    val shop = inventoryRepository.save(Inventory(userId, "Shop", "Front of store"))
    // The warehouse reorders at twice the shop's reorder point: each inventory sets its own.
    val stock =
      listOf(
        shirts.mapIndexed { i, sku -> Stocked(warehouse, sku, 40 + i * 12, 20) },
        mugs.map { Stocked(warehouse, it, 60, 30) },
        listOf(
          Stocked(warehouse, notebookSku, 150, 40),
          Stocked(shop, shirts[1], 6, 10),
          Stocked(shop, shirts[3], 3, 10),
          Stocked(shop, mugs[0], 12, 15),
          Stocked(shop, notebookSku, 0, 20),
        ),
        moreSampleItems(userId).flatMapIndexed { i, (sku, reorderPoint) ->
          // Plenty in the warehouse except every 7th item; the shop has two in three items, a mix
          // of plenty, low (at or under the reorder point) and none.
          val inWarehouse = if (i % 7 == 3) reorderPoint / 2 else reorderPoint * 3 + (i * 17) % 40
          val inShop = listOf(reorderPoint + 8, reorderPoint - 2, reorderPoint * 2, 0, reorderPoint)
          listOfNotNull(
            Stocked(warehouse, sku, inWarehouse, reorderPoint * 2),
            if (i % 3 == 2) null
            else Stocked(shop, sku, inShop[i % inShop.size].coerceAtLeast(0), reorderPoint),
          )
        },
      )
    movementRepository.saveAll(
      stock.flatten().flatMapIndexed { i, (inventory, sku, quantity, reorderPoint) ->
        sampleHistory(inventory, sku, quantity, user.username, now, i).also {
          inventory.setReorderPoint(sku.id!!, reorderPoint)
        }
      }
    )
  }

  private data class Stocked(
    val inventory: Inventory,
    val sku: SKU,
    val quantity: Int,
    val reorderPoint: Int,
  )

  /** A small shop's other products, with their SKUs and the shop's reorder point for each. */
  private fun moreSampleItems(userId: Long): List<Pair<SKU, Int>> =
    listOf(
        SampleProduct(
          "Pullover hoodie",
          "Brushed fleece",
          "Northwind",
          "HOODIE",
          "18.00",
          10,
          "Size" to listOf("S", "M", "L", "XL"),
        ),
        SampleProduct(
          "Ribbed beanie",
          "Merino blend",
          "Northwind",
          "BEANIE",
          "5.40",
          8,
          "Colour" to listOf("Grey", "Navy", "Mustard"),
        ),
        SampleProduct(
          "Crew socks",
          "Pack of two",
          "Northwind",
          "SOCKS",
          "3.10",
          12,
          "Size" to listOf("S-M", "L-XL"),
        ),
        SampleProduct(
          "Canvas tote",
          "Heavy cotton, 10 litres",
          "Northwind",
          "TOTE",
          "4.20",
          10,
          "Colour" to listOf("Natural", "Black"),
        ),
        SampleProduct(
          "Water bottle",
          "750 ml, insulated",
          "Fieldline",
          "BOTTLE",
          "8.90",
          6,
          "Colour" to listOf("Sage", "Sand", "Black"),
        ),
        SampleProduct(
          "Travel tumbler",
          "400 ml with lid",
          "Fieldline",
          "TUMBLER",
          "7.50",
          6,
          "Colour" to listOf("Steel", "Black"),
        ),
        SampleProduct(
          "Gel pens",
          "Pack of five",
          "Paperhouse",
          "PENS",
          "2.10",
          20,
          "Ink" to listOf("Black", "Blue"),
        ),
        SampleProduct(
          "Greeting card",
          "With envelope",
          "Paperhouse",
          "CARD",
          "0.90",
          15,
          "Design" to listOf("Fern", "Wave", "Sun"),
        ),
        SampleProduct(
          "Sticker sheet",
          "Twelve vinyl stickers",
          "Paperhouse",
          "STICKERS",
          "1.20",
          25,
        ),
        SampleProduct("Weekly planner", "Undated, 52 weeks", "Paperhouse", "PLANNER", "4.60", 8),
        SampleProduct(
          "Scented candle",
          "Soy wax, 40 hours",
          "Ember & Co",
          "CANDLE",
          "6.30",
          6,
          "Scent" to listOf("Cedar", "Fig", "Lavender"),
        ),
        SampleProduct(
          "Linen tea towel",
          "Stonewashed",
          "Ember & Co",
          "TOWEL",
          "3.80",
          8,
          "Colour" to listOf("Oat", "Rust"),
        ),
        SampleProduct("Enamel pin", "Hard enamel, gold plated", "Ember & Co", "PIN", "1.50", 20),
      )
      .flatMap { sample ->
        val product =
          productRepository.save(Product(userId, sample.name, sample.description, sample.brand))
        val values = sample.option?.second ?: listOf(null)
        val option =
          sample.option?.let { (name, v) -> optionRepository.save(Option(product.id!!, name, v)) }
        values.map { value ->
          val name =
            listOfNotNull(sample.code, value?.uppercase()?.replace(' ', '-')).joinToString("-")
          val sku = SKU(product.id!!, name, BigDecimal(sample.cost), 120)
          if (option != null && value != null) sku.select(option, value)
          skuRepository.save(sku) to sample.reorderPoint
        }
      }

  private class SampleProduct(
    val name: String,
    val description: String,
    val brand: String,
    val code: String,
    val cost: String,
    val reorderPoint: Int,
    val option: Pair<String, List<String>>? = null,
  )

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
    val hours = (seed % 24) * 3L // under 3 days: the newest movement stays in the past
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

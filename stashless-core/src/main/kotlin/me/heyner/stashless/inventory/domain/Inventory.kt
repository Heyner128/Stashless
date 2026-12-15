package me.heyner.stashless.inventory.domain

import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.MapKeyColumn
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.time.Instant
import java.util.Collections
import java.util.Date
import java.util.UUID
import me.heyner.stashless.shared.domain.EntityNotFoundException
import me.heyner.stashless.shared.domain.effectiveClass
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.Fetch
import org.hibernate.annotations.FetchMode
import org.hibernate.annotations.UpdateTimestamp

/**
 * Aggregate root of the inventory context: a user's stock, as catalog SKU id → quantity. SKUs and
 * the owner are referenced by id only.
 */
@Entity
@Table(uniqueConstraints = [UniqueConstraint(columnNames = ["user_id", "name"])])
class Inventory(ownerId: Long, name: String, description: String?) {
  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  var id: UUID? = null
    protected set

  @Column(nullable = false)
  var name: String = name
    protected set

  var description: String? = description
    protected set

  @ElementCollection(fetch = FetchType.EAGER)
  @Fetch(FetchMode.SUBSELECT)
  @CollectionTable(name = "inventory_items", joinColumns = [JoinColumn(name = "inventory_id")])
  @MapKeyColumn(name = "sku_id")
  @Column(name = "quantity", nullable = false)
  private var _items: MutableMap<UUID, Int> = HashMap()

  @Column(name = "user_id", nullable = false)
  var userId: Long = ownerId
    protected set

  @CreationTimestamp
  var createdAt: Date? = null
    protected set

  @UpdateTimestamp
  var updatedAt: Date? = null
    protected set

  /** SKU id → quantity. */
  val items: Map<UUID, Int>
    get() = Collections.unmodifiableMap(_items)

  /** Partial update: `null` arguments leave the field unchanged. */
  fun update(name: String?, description: String?) {
    name?.let { this.name = it }
    description?.let { this.description = it }
  }

  fun skuIds(): Set<UUID> = Collections.unmodifiableSet(_items.keys)

  /**
   * Adds the SKU or sets its quantity, the only way to change one: the change is returned as a
   * movement for the caller to save, or `null` when the quantity stays the same.
   */
  fun stock(
    skuId: UUID,
    skuName: String,
    quantity: Int,
    reason: MovementReason,
    by: String,
    at: Instant = Instant.now(),
  ): StockMovement? {
    require(quantity >= 0) { "A quantity can't be negative" }
    val change = quantity - (_items[skuId] ?: 0)
    _items[skuId] = quantity
    return if (change == 0) null else movement(skuId, skuName, change, quantity, reason, by, at)
  }

  /**
   * Quantity stocked for the SKU.
   *
   * @throws EntityNotFoundException if the SKU is not stocked here
   */
  fun quantityOf(skuId: UUID): Int =
    _items[skuId] ?: throw EntityNotFoundException("error.inventory.itemNotFound")

  /**
   * Removes the SKU from this inventory.
   *
   * @return the [MovementReason.REMOVED] movement, or `null` if none was left
   * @throws EntityNotFoundException if the SKU is not stocked here
   */
  fun unstock(skuId: UUID, skuName: String, by: String): StockMovement? {
    val quantity =
      _items.remove(skuId) ?: throw EntityNotFoundException("error.inventory.itemNotFound")
    return if (quantity == 0) null
    else movement(skuId, skuName, -quantity, 0, MovementReason.REMOVED, by, Instant.now())
  }

  private fun movement(
    skuId: UUID,
    skuName: String,
    change: Int,
    quantityAfter: Int,
    reason: MovementReason,
    by: String,
    at: Instant,
  ) =
    StockMovement(
      userId,
      checkNotNull(id) { "Save the inventory before changing its stock" },
      skuId,
      skuName,
      change,
      quantityAfter,
      reason,
      by,
      at,
    )

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is Inventory &&
        effectiveClass() == other.effectiveClass() &&
        id != null &&
        id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "Inventory(id=$id, name=$name, description=$description, items=$_items, userId=$userId, " +
      "createdAt=$createdAt, updatedAt=$updatedAt)"
}

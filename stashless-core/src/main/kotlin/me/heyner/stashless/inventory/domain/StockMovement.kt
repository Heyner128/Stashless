package me.heyner.stashless.inventory.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID
import me.heyner.stashless.shared.domain.effectiveClass

/** Why a quantity changed. Counts, transfers and sales add their own reasons. */
enum class MovementReason {
  /** The quantity an item had when stock history started. */
  STARTING,
  RECEIVED,
  ADJUSTED,
  REMOVED,
}

/**
 * One change to the quantity of a SKU in an inventory. Movements are only created by [Inventory]
 * and never change. The SKU is referenced by id without a foreign key, and its name is copied, so
 * the history outlives a removed item.
 */
@Entity
@Table(name = "stock_movement")
class StockMovement(
  userId: Long,
  inventoryId: UUID,
  skuId: UUID,
  skuName: String,
  change: Int,
  quantityAfter: Int,
  reason: MovementReason,
  createdBy: String,
  createdAt: Instant,
) {
  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  var id: UUID? = null
    protected set

  @Column(name = "user_id", nullable = false)
  var userId: Long = userId
    protected set

  @Column(name = "inventory_id", nullable = false)
  var inventoryId: UUID = inventoryId
    protected set

  @Column(name = "sku_id", nullable = false)
  var skuId: UUID = skuId
    protected set

  @Column(name = "sku_name", nullable = false)
  var skuName: String = skuName
    protected set

  @Column(name = "quantity_change", nullable = false)
  var change: Int = change
    protected set

  @Column(name = "quantity_after", nullable = false)
  var quantityAfter: Int = quantityAfter
    protected set

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  var reason: MovementReason = reason
    protected set

  @Column(name = "created_by", nullable = false)
  var createdBy: String = createdBy
    protected set

  @Column(name = "created_at", nullable = false)
  var createdAt: Instant = createdAt
    protected set

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is StockMovement &&
        effectiveClass() == other.effectiveClass() &&
        id != null &&
        id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "StockMovement(id=$id, inventoryId=$inventoryId, skuId=$skuId, change=$change, " +
      "quantityAfter=$quantityAfter, reason=$reason, createdBy=$createdBy, createdAt=$createdAt)"
}

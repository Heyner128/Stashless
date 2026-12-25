package me.heyner.stashless.inventory.domain

import jakarta.persistence.Column
import jakarta.persistence.Embeddable

/**
 * A SKU as stocked in one inventory: its quantity and reorder point there (see GLOSSARY.md). Values
 * are replaced, never changed, through [Inventory].
 */
@Embeddable
class Item(quantity: Int, reorderPoint: Int?) {
  init {
    require(quantity >= 0) { "A quantity can't be negative" }
    require(reorderPoint == null || reorderPoint >= 0) { "A reorder point can't be negative" }
  }

  @Column(name = "quantity", nullable = false)
  var quantity: Int = quantity
    protected set

  /** At or under this quantity the item is low; `null`: never low. */
  @Column(name = "reorder_point")
  var reorderPoint: Int? = reorderPoint
    protected set

  /** The stock rule: out of stock at zero, low at or under the reorder point. */
  val status: StockStatus
    get() {
      val point = reorderPoint
      return when {
        quantity == 0 -> StockStatus.OUT
        point != null && quantity <= point -> StockStatus.LOW
        else -> StockStatus.OK
      }
    }

  override fun toString(): String = "Item(quantity=$quantity, reorderPoint=$reorderPoint)"
}

enum class StockStatus {
  OUT,
  LOW,
  OK,
}

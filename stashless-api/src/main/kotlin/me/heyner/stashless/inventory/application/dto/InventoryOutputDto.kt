package me.heyner.stashless.inventory.application.dto

import java.util.Date
import java.util.UUID

data class InventoryOutputDto(
  var id: UUID? = null,
  var name: String? = null,
  var description: String? = null,
  var items: List<InventoryItemOutputDto>? = null,
  /** Number of items (SKUs) stocked. */
  var itemCount: Int = 0,
  /** Units on hand across every item. */
  var onHand: Int = 0,
  /** Items with no units left. */
  var outOfStock: Int = 0,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

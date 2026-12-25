package me.heyner.stashless.inventory.application.dto

import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.PositiveOrZero
import java.util.UUID

/** A SKU from the catalog, stocked with a quantity and a reorder point. */
class InventoryItemInputDto {
  @field:NotNull lateinit var skuId: UUID

  @field:PositiveOrZero var quantity: Int = 0

  @field:PositiveOrZero(message = "{validation.reorderPoint.positiveOrZero}")
  var reorderPoint: Int? = null
}

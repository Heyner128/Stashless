package me.heyner.stashless.inventory.application.dto

import java.math.BigDecimal
import java.util.UUID

data class InventoryItemOutputDto(
  var uuid: UUID? = null,
  var productUuid: UUID? = null,
  var costPrice: BigDecimal? = null,
  var marginPercentage: Int = 0,
  var name: String? = null,
  var options: Map<String, String>? = null,
  var quantity: Int = 0,
  var reorderPoint: Int? = null,
)

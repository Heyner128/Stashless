package me.heyner.stashless.inventory.application.dto

import java.math.BigDecimal
import java.util.UUID
import me.heyner.stashless.inventory.domain.StockStatus

/** An item: its SKU's catalog details, then its quantity, reorder point and status here. */
data class InventoryItemOutputDto(
  var skuId: UUID? = null,
  var productUuid: UUID? = null,
  var name: String? = null,
  var options: Map<String, String>? = null,
  var costPrice: BigDecimal? = null,
  var marginPercentage: Int = 0,
  var quantity: Int = 0,
  var reorderPoint: Int? = null,
  var status: StockStatus? = null,
)

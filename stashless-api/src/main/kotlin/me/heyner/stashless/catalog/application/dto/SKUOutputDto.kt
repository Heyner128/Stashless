package me.heyner.stashless.catalog.application.dto

import java.math.BigDecimal
import java.util.Date
import java.util.UUID

data class SKUOutputDto(
  var id: UUID? = null,
  var productUuid: UUID? = null,
  var name: String? = null,
  var costPrice: BigDecimal? = null,
  var marginPercentage: Int = 0,
  var options: Map<String, String>? = null,
  var reorderPoint: Int? = null,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

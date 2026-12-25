package me.heyner.stashless.catalog.application.dto

import java.math.BigDecimal
import java.util.UUID

data class SKUOutputDto(
  var id: UUID? = null,
  var productUuid: UUID? = null,
  var productName: String? = null,
  var name: String? = null,
  var costPrice: BigDecimal? = null,
  var marginPercentage: Int = 0,
  /** Option name → chosen value. */
  var options: Map<String, String>? = null,
)

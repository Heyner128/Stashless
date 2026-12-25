package me.heyner.stashless.catalog.application.dto

import java.util.Date
import java.util.UUID

data class ProductOutputDto(
  var id: UUID? = null,
  var name: String? = null,
  var description: String? = null,
  var brand: String? = null,
  /** Number of variants (SKUs); filled in the product list only. */
  var variants: Int = 0,
  /** Units on hand across every inventory; filled in the product list only. */
  var onHand: Int = 0,
  /** Filled for one product only. */
  var options: List<OptionOutputDto>? = null,
  /** Filled for one product only. */
  var skus: List<SKUOutputDto>? = null,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

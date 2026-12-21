package me.heyner.stashless.inventory.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.PositiveOrZero
import java.math.BigDecimal
import java.util.UUID

class InventoryItemInputDto {
  @field:NotNull lateinit var productUuid: UUID

  @field:NotNull lateinit var costPrice: BigDecimal

  var marginPercentage: Int = 0

  @field:NotBlank(message = "{validation.name.notBlank}") lateinit var name: String

  var options: Map<String, String>? = null

  @field:PositiveOrZero(message = "{validation.reorderPoint.positiveOrZero}")
  var reorderPoint: Int? = null

  var quantity: Int = 0
}

package me.heyner.stashless.catalog.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal
import java.util.UUID

class SKUInputDto {
  /** The SKU to change; `null` creates one. */
  var id: UUID? = null

  @field:NotBlank(message = "{validation.name.notBlank}") lateinit var name: String

  @field:NotNull lateinit var costPrice: BigDecimal

  var marginPercentage: Int = 0

  /** Option name → chosen value. */
  var options: Map<String, String>? = null
}

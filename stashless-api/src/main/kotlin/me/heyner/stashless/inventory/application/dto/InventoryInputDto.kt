package me.heyner.stashless.inventory.application.dto

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

/** An inventory with, optionally, all its items; `null` items leave them unchanged. */
class InventoryInputDto {
  @field:NotBlank(message = "{validation.name.notBlank}")
  @field:Size(min = 4, message = "{validation.name.size}")
  lateinit var name: String

  var description: String? = null

  /** Every item the inventory should hold: missing ones are removed. */
  @field:Valid var items: List<InventoryItemInputDto>? = null
}

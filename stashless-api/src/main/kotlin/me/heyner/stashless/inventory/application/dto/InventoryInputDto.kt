package me.heyner.stashless.inventory.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

class InventoryInputDto {
  @field:NotBlank(message = "{validation.name.notBlank}")
  @field:Size(min = 4, message = "{validation.name.size}")
  lateinit var name: String

  var description: String? = null
}

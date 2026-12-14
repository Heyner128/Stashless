package me.heyner.stashless.inventory.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

class InventoryInputDto {
  @field:NotBlank(message = "The name can't be empty")
  @field:Size(min = 4, message = "The minimum name length is 4 characters")
  lateinit var name: String

  var description: String? = null
}

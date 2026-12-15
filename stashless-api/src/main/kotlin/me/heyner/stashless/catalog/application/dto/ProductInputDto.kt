package me.heyner.stashless.catalog.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

class ProductInputDto {
  @field:NotBlank(message = "{validation.name.notBlank}") lateinit var name: String

  @field:NotNull lateinit var description: String

  @field:NotBlank(message = "{validation.brand.notBlank}") lateinit var brand: String
}

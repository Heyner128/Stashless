package me.heyner.stashless.catalog.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

class ProductInputDto {
  @field:NotBlank(message = "The name can't be empty") lateinit var name: String

  @field:NotNull lateinit var description: String

  @field:NotBlank(message = "The brand can't be empty") lateinit var brand: String
}

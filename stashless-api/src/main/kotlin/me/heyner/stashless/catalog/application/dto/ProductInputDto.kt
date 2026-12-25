package me.heyner.stashless.catalog.application.dto

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

/** A product with, optionally, its options and SKUs; a `null` list leaves those unchanged. */
class ProductInputDto {
  @field:NotBlank(message = "{validation.name.notBlank}") lateinit var name: String

  @field:NotNull lateinit var description: String

  @field:NotBlank(message = "{validation.brand.notBlank}") lateinit var brand: String

  /** Matched by name: same name keeps the option, absent is deleted, new is created. */
  @field:Valid var options: List<OptionInputDto>? = null

  /** Matched by id: absent is deleted (refused while stocked), without an id is created. */
  @field:Valid var skus: List<SKUInputDto>? = null
}

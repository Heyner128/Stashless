package me.heyner.stashless.catalog.application.dto

import jakarta.validation.constraints.NotBlank

class OptionInputDto {
  @field:NotBlank(message = "{validation.optionName.notBlank}") lateinit var name: String

  var values: Set<String>? = null
}

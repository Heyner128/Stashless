package me.heyner.stashless.catalog.application.dto

import jakarta.validation.constraints.NotBlank

class OptionInputDto {
  @field:NotBlank(message = "The option name can't be empty") lateinit var name: String

  var values: Set<String>? = null
}

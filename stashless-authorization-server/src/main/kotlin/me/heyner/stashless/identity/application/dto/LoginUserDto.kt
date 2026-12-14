package me.heyner.stashless.identity.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

class LoginUserDto {
  @field:NotNull
  @field:NotBlank(message = "The username can't be empty")
  lateinit var username: String

  @field:NotNull
  @field:NotBlank(message = "The password can't be empty")
  lateinit var password: String
}

package me.heyner.stashless.identity.application.dto

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

class LoginUserDto {
  @field:NotNull
  @field:NotBlank(message = "{validation.username.notBlank}")
  lateinit var username: String

  @field:NotNull
  @field:NotBlank(message = "{validation.password.notBlank}")
  lateinit var password: String
}

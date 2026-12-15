package me.heyner.stashless.identity.application.dto

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches

@PasswordMatches(message = "{validation.passwords.match}")
class RegisterUserDto {

  @field:NotNull
  @field:NotBlank(message = "{validation.email.notBlank}")
  @field:Email(message = "{validation.email.invalid}")
  lateinit var email: String

  @field:NotNull
  @field:NotBlank(message = "{validation.username.notBlank}")
  @field:Size(min = 4, message = "{validation.username.size}")
  lateinit var username: String

  @field:NotBlank(message = "{validation.password.notBlank}")
  @field:Pattern(
    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@\$!%*?&])[A-Za-z\\d@\$!%*?&]{8,}\$",
    message = "{validation.password.pattern}",
  )
  var password: String? = null

  @field:NotBlank(message = "{validation.matchingPassword.notBlank}")
  var matchingPassword: String? = null
}

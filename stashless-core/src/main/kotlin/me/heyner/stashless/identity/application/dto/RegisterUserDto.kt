package me.heyner.stashless.identity.application.dto

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches

@PasswordMatches(message = "The passwords don't match")
class RegisterUserDto {

  @field:NotNull
  @field:NotBlank(message = "The email can't be empty")
  @field:Email
  lateinit var email: String

  @field:NotNull
  @field:NotBlank(message = "The username can't be empty")
  @field:Size(min = 4, message = "The minimum username length is 4 characters")
  lateinit var username: String

  @field:NotBlank(message = "The password can't be empty")
  @field:Pattern(
    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@\$!%*?&])[A-Za-z\\d@\$!%*?&]{8,}\$",
    message =
      "The password should contain an uppercase letter, a lowercase letter, a digit an special character in @\$!%*?& and be at least 8 characters long",
  )
  var password: String? = null

  @field:NotBlank(message = "The matching password can't be empty")
  var matchingPassword: String? = null
}

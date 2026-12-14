package me.heyner.stashless.identity.application.dto

import com.fasterxml.jackson.annotation.JsonProperty
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches
import me.heyner.stashless.identity.application.validation.ValidEmail
import me.heyner.stashless.identity.domain.Authority

@PasswordMatches
class UpdateUserDto {
  @field:NotNull lateinit var username: String

  @field:NotNull @field:ValidEmail lateinit var email: String

  @field:Size(min = 1) var authorities: Set<Authority>? = null

  @field:JsonProperty(access = JsonProperty.Access.WRITE_ONLY) var oldPassword: String? = null

  @field:Pattern(
    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@\$!%*?&])[A-Za-z\\d@\$!%*?&]{8,}\$",
    message =
      "The password should contain an uppercase letter, a lowercase letter, a digit an special character in @\$!%*?& and be at least 8 characters long",
  )
  var newPassword: String? = null

  var newMatchingPassword: String? = null
}

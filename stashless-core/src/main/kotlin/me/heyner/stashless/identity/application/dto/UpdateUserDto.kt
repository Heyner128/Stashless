package me.heyner.stashless.identity.application.dto

import com.fasterxml.jackson.annotation.JsonProperty
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import me.heyner.stashless.identity.application.validation.PasswordMatches
import me.heyner.stashless.identity.application.validation.ValidEmail

@PasswordMatches
class UpdateUserDto {
  @field:NotNull lateinit var username: String

  @field:NotNull @field:ValidEmail lateinit var email: String

  @field:JsonProperty(access = JsonProperty.Access.WRITE_ONLY) var oldPassword: String? = null

  @field:Pattern(
    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@\$!%*?&])[A-Za-z\\d@\$!%*?&]{8,}\$",
    message = "{validation.password.pattern}",
  )
  var newPassword: String? = null

  var newMatchingPassword: String? = null

  /** Turns the daily low-stock email on or off; `null` leaves it as it is. */
  var lowStockEmail: Boolean? = null
}

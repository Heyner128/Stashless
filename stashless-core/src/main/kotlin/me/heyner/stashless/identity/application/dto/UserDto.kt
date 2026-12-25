package me.heyner.stashless.identity.application.dto

import com.fasterxml.jackson.annotation.JsonProperty
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches
import me.heyner.stashless.identity.application.validation.ValidEmail
import me.heyner.stashless.identity.domain.Authority

@PasswordMatches
class UserDto {
  @field:NotNull lateinit var username: String

  @field:NotNull @field:ValidEmail lateinit var email: String

  @field:Size(min = 1) var authorities: Set<Authority>? = null

  /** Whether the user gets the daily low-stock email. */
  var lowStockEmail: Boolean = true

  @field:JsonProperty(access = JsonProperty.Access.WRITE_ONLY) var password: String? = null

  /** Set for demo accounts: when the account and its data are deleted. */
  var demoExpiresAt: java.time.Instant? = null
}

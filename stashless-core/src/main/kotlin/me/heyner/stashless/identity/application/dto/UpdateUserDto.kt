package me.heyner.stashless.identity.application.dto

import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSetter
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches
import me.heyner.stashless.identity.application.validation.ValidEmail
import me.heyner.stashless.identity.domain.Authority
import org.springframework.security.core.GrantedAuthority

@PasswordMatches
class UpdateUserDto {
  @field:NotNull lateinit var username: String

  @field:NotNull @field:ValidEmail lateinit var email: String

  @field:Size(min = 1) @set:JsonSetter var authorities: Set<Authority>? = null

  @field:JsonProperty(access = JsonProperty.Access.WRITE_ONLY) var oldPassword: String? = null

  @field:Pattern(
    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@\$!%*?&])[A-Za-z\\d@\$!%*?&]{8,}\$",
    message =
      "The password should contain an uppercase letter, a lowercase letter, a digit an special character in @\$!%*?& and be at least 8 characters long",
  )
  var newPassword: String? = null

  var newMatchingPassword: String? = null

  // Spring Security shit don't touch
  fun setAuthorities(authorities: Collection<GrantedAuthority>) {
    this.authorities = authorities.map { Authority.valueOf(it.authority!!) }.toSet()
  }
}

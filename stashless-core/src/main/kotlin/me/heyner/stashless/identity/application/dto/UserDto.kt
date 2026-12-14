package me.heyner.stashless.identity.application.dto

import com.fasterxml.jackson.annotation.JsonProperty
import com.fasterxml.jackson.annotation.JsonSetter
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import me.heyner.stashless.identity.application.validation.PasswordMatches
import me.heyner.stashless.identity.application.validation.ValidEmail
import me.heyner.stashless.identity.domain.Authority
import org.springframework.security.core.GrantedAuthority

@PasswordMatches
class UserDto {
  @field:NotNull lateinit var username: String

  @field:NotNull @field:ValidEmail lateinit var email: String

  // No public `setAuthorities(Set)`: ModelMapper must only see the GrantedAuthority overload below.
  @field:Size(min = 1)
  var authorities: Set<Authority>? = null
    private set

  @field:JsonProperty(access = JsonProperty.Access.WRITE_ONLY) var password: String? = null

  @JsonSetter("authorities")
  fun authorities(authorities: Set<Authority>?) {
    this.authorities = authorities
  }

  // Spring Security shit don't touch: ModelMapper maps User.getAuthorities() through this
  fun setAuthorities(authorities: Collection<GrantedAuthority>) {
    this.authorities = authorities.map { Authority.valueOf(it.authority!!) }.toSet()
  }
}

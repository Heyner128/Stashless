package me.heyner.stashless.identity.application

import me.heyner.stashless.identity.application.dto.UserDto
import me.heyner.stashless.identity.domain.Authority
import me.heyner.stashless.identity.domain.User
import org.mapstruct.Mapper
import org.springframework.security.core.GrantedAuthority

@Mapper(componentModel = "spring")
interface UserMapper {
  fun toDto(user: User): UserDto

  fun toAuthority(authority: GrantedAuthority): Authority = Authority.valueOf(authority.authority!!)
}

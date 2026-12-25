package me.heyner.stashless.identity.application

import jakarta.validation.Valid
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto
import me.heyner.stashless.identity.application.dto.UserDto
import me.heyner.stashless.identity.domain.User
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.shared.domain.ExistingEntityException
import org.slf4j.LoggerFactory
import org.springframework.context.i18n.LocaleContextHolder
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service

@Service
class UserService(
  private val userRepository: UserRepository,
  private val passwordEncoder: PasswordEncoder,
  private val userMapper: UserMapper,
) : UserDetailsService {

  /** @throws ExistingEntityException if the email or username is taken */
  fun signUp(@Valid registerUserDto: RegisterUserDto): UserDto =
    try {
      val user =
        User(
          registerUserDto.email,
          registerUserDto.username,
          registerUserDto.password!!,
          passwordEncoder,
        )
      user.useLanguage(LocaleContextHolder.getLocale().language)
      userRepository.save(user)
      userMapper.toDto(user)
    } catch (e: DataIntegrityViolationException) {
      throw ExistingEntityException("error.user.exists", registerUserDto.email)
    }

  /**
   * @throws ExistingEntityException if the new email or username is taken
   * @throws me.heyner.stashless.identity.domain.WrongPasswordException if a new password is given
   *   without the right current one
   */
  fun updateUser(username: String, userDto: UpdateUserDto): UserDto {
    val user = findUser(username)
    user.updateProfile(userDto.username, userDto.email, userDto.lowStockEmail)
    user.useLanguage(LocaleContextHolder.getLocale().language)
    userDto.newPassword?.let { user.changePassword(userDto.oldPassword, it, passwordEncoder) }

    val savedUser =
      try {
        userRepository.save(user)
      } catch (e: DataIntegrityViolationException) {
        throw ExistingEntityException("error.user.exists", userDto.email)
      }
    logger.info("Updated user: {}", user)
    return userMapper.toDto(savedUser)
  }

  /**
   * Resolves the id other aggregates use to reference this user as their owner.
   *
   * @throws UsernameNotFoundException if no such user exists
   */
  fun idOf(username: String): Long = findUser(username).id!!

  /** @throws UsernameNotFoundException if no such user exists */
  fun findUser(username: String): User {
    val user =
      userRepository.findByUsername(username) ?: throw UsernameNotFoundException("Not found")
    logger.info("Found user: {}", user)
    return user
  }

  /**
   * Returns a detached copy rather than the entity: the authentication's principal ends up
   * serialized into stored OAuth2 authorizations, which only accept Spring Security types.
   */
  override fun loadUserByUsername(username: String): UserDetails =
    org.springframework.security.core.userdetails.User.withUserDetails(findUser(username)).build()

  companion object {
    private val logger = LoggerFactory.getLogger(UserService::class.java)
  }
}

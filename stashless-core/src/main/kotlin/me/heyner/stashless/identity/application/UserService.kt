package me.heyner.stashless.identity.application

import jakarta.validation.Valid
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto
import me.heyner.stashless.identity.application.dto.UserDto
import me.heyner.stashless.identity.domain.User
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.shared.domain.ExistingEntityException
import org.modelmapper.ModelMapper
import org.slf4j.LoggerFactory
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service

@Service
class UserService(
  private val userRepository: UserRepository,
  private val passwordEncoder: PasswordEncoder,
) : UserDetailsService {

  private val modelMapper = ModelMapper()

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
      userRepository.save(user)
      modelMapper.map(user, UserDto::class.java)
    } catch (e: DataIntegrityViolationException) {
      throw ExistingEntityException(registerUserDto.email)
    }

  fun updateUser(username: String, userDto: UpdateUserDto): UserDto {
    val user = loadUserByUsername(username)
    user.updateProfile(userDto.username, userDto.email)
    userDto.authorities?.let { user.replaceAuthorities(it) }
    userDto.newPassword?.let { user.changePassword(userDto.oldPassword, it, passwordEncoder) }

    val savedUser = userRepository.save(user)
    logger.info("Updated user: {}", user)
    return modelMapper.map(savedUser, UserDto::class.java)
  }

  /**
   * Resolves the id other aggregates use to reference this user as their owner.
   *
   * @throws UsernameNotFoundException if no such user exists
   */
  fun idOf(username: String): Long = loadUserByUsername(username).id!!

  override fun loadUserByUsername(username: String): User {
    val user =
      userRepository.findByUsername(username) ?: throw UsernameNotFoundException("Not found")
    logger.info("Found user: {}", user)
    return user
  }

  companion object {
    private val logger = LoggerFactory.getLogger(UserService::class.java)
  }
}

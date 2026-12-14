package me.heyner.stashless.identity.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import me.heyner.stashless.identity.application.UserMapper
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto
import me.heyner.stashless.identity.application.dto.UserDto
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@Tag(name = "Users")
@RestController
@RequestMapping("/users")
class UserController(
  private val userService: UserService,
  private val userMapper: UserMapper,
) {

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  fun register(@RequestBody @Valid registerUserDto: RegisterUserDto): UserDto =
    userService.signUp(registerUserDto)

  @SecurityRequirement(name = "JWT token")
  @GetMapping("/{username}")
  fun getUser(@PathVariable username: String): UserDto =
    userMapper.toDto(userService.loadUserByUsername(username))

  @SecurityRequirement(name = "JWT token")
  @PutMapping("/{username}")
  fun updateUser(
    @PathVariable username: String,
    @RequestBody @Valid userDto: UpdateUserDto,
  ): UserDto = userService.updateUser(username, userDto)
}

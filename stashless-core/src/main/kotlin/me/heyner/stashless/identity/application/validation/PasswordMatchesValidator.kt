package me.heyner.stashless.identity.application.validation

import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import me.heyner.stashless.identity.application.dto.RegisterUserDto
import me.heyner.stashless.identity.application.dto.UpdateUserDto

class PasswordMatchesValidator : ConstraintValidator<PasswordMatches, Any> {
  override fun isValid(obj: Any?, context: ConstraintValidatorContext): Boolean =
    when (obj) {
      is UpdateUserDto -> obj.oldPassword == null || obj.newPassword == obj.newMatchingPassword
      is RegisterUserDto -> obj.password != null && obj.password == obj.matchingPassword
      else -> false
    }
}

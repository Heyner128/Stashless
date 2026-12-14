package me.heyner.stashless.identity.application.validation

import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext

class EmailValidator : ConstraintValidator<ValidEmail, String> {

  override fun isValid(value: String?, context: ConstraintValidatorContext): Boolean =
    value != null && EMAIL_PATTERN.matches(value)

  companion object {
    private val EMAIL_PATTERN =
      Regex("^[_A-Za-z0-9-+]+(.[_A-Za-z0-9-]+)*@[A-Za-z0-9-]+(.[A-Za-z0-9]+)*(.[A-Za-z]{2,})\$")
  }
}

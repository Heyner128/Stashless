package me.heyner.stashless.shared.interfaces

import me.heyner.stashless.identity.domain.DemoAccountException
import me.heyner.stashless.identity.domain.WrongPasswordException
import me.heyner.stashless.shared.domain.EntityInUseException
import me.heyner.stashless.shared.domain.EntityNotFoundException
import me.heyner.stashless.shared.domain.ExistingEntityException
import me.heyner.stashless.shared.domain.LocalizedException
import org.springframework.context.MessageSource
import org.springframework.context.i18n.LocaleContextHolder
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice

/**
 * Turns errors into RFC 9457 problem details whose `detail` is a message for the user, in the
 * request's language (Accept-Language, see LocalizationConfiguration). Used by the API and the
 * authorization server.
 */
@RestControllerAdvice
class ApiExceptionHandler(private val messageSource: MessageSource) {

  @ExceptionHandler(EntityNotFoundException::class)
  fun notFound(e: EntityNotFoundException): ProblemDetail = problem(HttpStatus.NOT_FOUND, e)

  @ExceptionHandler(UsernameNotFoundException::class)
  fun userNotFound(e: UsernameNotFoundException): ProblemDetail =
    problem(HttpStatus.NOT_FOUND, "error.user.notFound")

  @ExceptionHandler(ExistingEntityException::class, EntityInUseException::class)
  fun conflict(e: LocalizedException): ProblemDetail = problem(HttpStatus.CONFLICT, e)

  @ExceptionHandler(DataIntegrityViolationException::class)
  fun integrityViolation(e: DataIntegrityViolationException): ProblemDetail =
    problem(HttpStatus.CONFLICT, "error.conflict")

  @ExceptionHandler(DemoAccountException::class)
  fun demoAccount(e: DemoAccountException): ProblemDetail = problem(HttpStatus.FORBIDDEN, e)

  @ExceptionHandler(WrongPasswordException::class)
  fun wrongPassword(e: WrongPasswordException): ProblemDetail = problem(HttpStatus.BAD_REQUEST, e)

  /** Domain invariants (`require`): the request asked for something the model forbids. */
  @ExceptionHandler(IllegalArgumentException::class)
  fun badRequest(e: IllegalArgumentException): ProblemDetail =
    problem(HttpStatus.BAD_REQUEST, "error.badRequest")

  /** Bean Validation already rendered each message in the request's language. */
  @ExceptionHandler(MethodArgumentNotValidException::class)
  fun invalid(e: MethodArgumentNotValidException): ProblemDetail =
    ProblemDetail.forStatusAndDetail(
      HttpStatus.BAD_REQUEST,
      e.bindingResult.allErrors.mapNotNull { it.defaultMessage }.sorted().joinToString(" "),
    )

  private fun problem(status: HttpStatus, e: LocalizedException): ProblemDetail =
    problem(status, e.messageKey, *e.args)

  private fun problem(status: HttpStatus, key: String, vararg args: Any): ProblemDetail =
    ProblemDetail.forStatusAndDetail(
      status,
      messageSource.getMessage(key, args, LocaleContextHolder.getLocale()),
    )
}

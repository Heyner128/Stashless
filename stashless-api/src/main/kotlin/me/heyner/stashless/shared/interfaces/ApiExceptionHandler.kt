package me.heyner.stashless.shared.interfaces

import me.heyner.stashless.shared.domain.EntityInUseException
import me.heyner.stashless.shared.domain.EntityNotFoundException
import me.heyner.stashless.shared.domain.ExistingEntityException
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice

/** Maps domain exceptions to HTTP problem responses. */
@RestControllerAdvice
class ApiExceptionHandler {

  @ExceptionHandler(EntityNotFoundException::class, UsernameNotFoundException::class)
  fun notFound(e: RuntimeException): ProblemDetail = problem(HttpStatus.NOT_FOUND, e)

  @ExceptionHandler(ExistingEntityException::class, EntityInUseException::class)
  fun conflict(e: RuntimeException): ProblemDetail = problem(HttpStatus.CONFLICT, e)

  @ExceptionHandler(DataIntegrityViolationException::class)
  fun integrityViolation(e: DataIntegrityViolationException): ProblemDetail =
    ProblemDetail.forStatusAndDetail(
      HttpStatus.CONFLICT,
      "The request conflicts with existing data",
    )

  @ExceptionHandler(IllegalArgumentException::class)
  fun badRequest(e: IllegalArgumentException): ProblemDetail = problem(HttpStatus.BAD_REQUEST, e)

  private fun problem(status: HttpStatus, e: RuntimeException): ProblemDetail =
    ProblemDetail.forStatusAndDetail(status, e.message ?: status.reasonPhrase)
}

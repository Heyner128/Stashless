package me.heyner.stashless.shared.domain

/**
 * A domain error shown to users: [messageKey] and [args] name a message in
 * `messages[_<lang>].properties`, which the error handler renders in the request's language.
 */
abstract class LocalizedException(val messageKey: String, vararg val args: Any) :
  RuntimeException(if (args.isEmpty()) messageKey else "$messageKey ${args.toList()}")

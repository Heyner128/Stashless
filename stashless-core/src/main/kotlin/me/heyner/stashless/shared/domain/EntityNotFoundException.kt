package me.heyner.stashless.shared.domain

class EntityNotFoundException(messageKey: String, vararg args: Any) :
  LocalizedException(messageKey, *args)

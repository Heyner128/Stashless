package me.heyner.stashless.shared.domain

/** Thrown when an aggregate can't be removed because another aggregate still references it. */
class EntityInUseException(messageKey: String, vararg args: Any) :
  LocalizedException(messageKey, *args)

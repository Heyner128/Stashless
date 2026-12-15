package me.heyner.stashless.shared.domain

class ExistingEntityException(messageKey: String, vararg args: Any) :
  LocalizedException(messageKey, *args)

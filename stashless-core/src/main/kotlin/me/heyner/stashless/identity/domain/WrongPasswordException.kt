package me.heyner.stashless.identity.domain

import me.heyner.stashless.shared.domain.LocalizedException

/** The current password given to confirm a change doesn't match. */
class WrongPasswordException : LocalizedException("error.password.wrong")

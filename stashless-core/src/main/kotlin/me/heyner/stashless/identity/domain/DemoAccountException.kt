package me.heyner.stashless.identity.domain

import me.heyner.stashless.shared.domain.LocalizedException

/** Demo accounts can't be changed: they're deleted after a week anyway. */
class DemoAccountException : LocalizedException("error.user.demo")

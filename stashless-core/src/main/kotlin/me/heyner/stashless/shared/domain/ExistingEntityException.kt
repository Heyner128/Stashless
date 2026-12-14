package me.heyner.stashless.shared.domain

class ExistingEntityException(name: String) : RuntimeException("The entity $name already exists")

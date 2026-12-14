package me.heyner.stashless.identity.domain

import org.springframework.data.repository.ListCrudRepository

interface UserRepository : ListCrudRepository<User, Long> {
  fun findByUsername(username: String): User?

  fun findByEmail(email: String): User?
}

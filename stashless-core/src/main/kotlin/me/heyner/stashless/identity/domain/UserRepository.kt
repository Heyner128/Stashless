package me.heyner.stashless.identity.domain

import java.time.Instant
import org.springframework.data.repository.ListCrudRepository

interface UserRepository : ListCrudRepository<User, Long> {
  fun findByUsername(username: String): User?

  fun findByEmail(email: String): User?

  fun findByDemoTokenHash(demoTokenHash: String): User?

  fun findByDemoExpiresAtBefore(time: Instant): List<User>

  /** Real accounts that want the daily low-stock email. */
  fun findByLowStockEmailTrueAndDemoExpiresAtIsNull(): List<User>
}

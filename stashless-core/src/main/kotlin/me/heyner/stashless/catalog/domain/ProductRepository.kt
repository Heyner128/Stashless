package me.heyner.stashless.catalog.domain

import java.util.UUID
import org.springframework.data.repository.ListCrudRepository

interface ProductRepository : ListCrudRepository<Product, UUID> {
  fun findByUserId(userId: Long): List<Product>

  fun findByIdAndUserId(id: UUID, userId: Long): Product?
}

package me.heyner.stashless.catalog.domain

import java.util.UUID
import org.springframework.data.repository.ListCrudRepository

interface SKURepository : ListCrudRepository<SKU, UUID> {
  fun findByProductId(productId: UUID): List<SKU>

  fun findByProductIdIn(productIds: Collection<UUID>): List<SKU>
}

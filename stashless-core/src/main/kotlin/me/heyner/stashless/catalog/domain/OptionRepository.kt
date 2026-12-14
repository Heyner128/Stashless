package me.heyner.stashless.catalog.domain

import java.util.UUID
import org.springframework.data.repository.ListCrudRepository

interface OptionRepository : ListCrudRepository<Option, UUID> {
  fun findByProductId(productId: UUID): List<Option>
}

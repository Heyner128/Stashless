package me.heyner.stashless.inventory.domain

import java.util.UUID
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.ListCrudRepository

interface InventoryRepository : ListCrudRepository<Inventory, UUID> {
  fun findByUserId(userId: Long): List<Inventory>

  fun findByIdAndUserId(id: UUID, userId: Long): Inventory?

  /** Whether any inventory stocks one of the given SKUs. Callers must not pass an empty set. */
  @Query("select count(i) > 0 from Inventory i join i._items it where key(it) in ?1")
  fun existsBySkuIdIn(skuIds: Collection<UUID>): Boolean
}

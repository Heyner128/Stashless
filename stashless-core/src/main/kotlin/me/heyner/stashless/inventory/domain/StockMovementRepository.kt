package me.heyner.stashless.inventory.domain

import java.util.UUID
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.repository.ListCrudRepository

interface StockMovementRepository : ListCrudRepository<StockMovement, UUID> {
  fun findByInventoryIdOrderByCreatedAtDesc(
    inventoryId: UUID,
    pageable: Pageable,
  ): Page<StockMovement>

  fun findByInventoryIdAndSkuIdOrderByCreatedAtDesc(
    inventoryId: UUID,
    skuId: UUID,
    pageable: Pageable,
  ): Page<StockMovement>

  fun deleteByInventoryId(inventoryId: UUID)
}

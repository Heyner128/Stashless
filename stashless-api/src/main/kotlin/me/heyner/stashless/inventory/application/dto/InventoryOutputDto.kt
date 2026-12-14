package me.heyner.stashless.inventory.application.dto

import java.util.Date
import java.util.UUID

data class InventoryOutputDto(
  var id: UUID? = null,
  var name: String? = null,
  var description: String? = null,
  var items: List<InventoryItemOutputDto>? = null,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

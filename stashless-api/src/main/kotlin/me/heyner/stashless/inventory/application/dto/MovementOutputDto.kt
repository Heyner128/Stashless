package me.heyner.stashless.inventory.application.dto

import java.time.Instant
import java.util.UUID
import me.heyner.stashless.inventory.domain.MovementReason

data class MovementOutputDto(
  var id: UUID? = null,
  var skuId: UUID? = null,
  var skuName: String? = null,
  var change: Int = 0,
  var quantityAfter: Int = 0,
  var reason: MovementReason? = null,
  var createdBy: String? = null,
  var createdAt: Instant? = null,
)

/** One page of movements, newest first. */
data class MovementPageDto(
  var items: List<MovementOutputDto> = emptyList(),
  var page: Int = 0,
  var totalPages: Int = 0,
)

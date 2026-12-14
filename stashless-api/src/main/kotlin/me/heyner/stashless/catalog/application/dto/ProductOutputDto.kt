package me.heyner.stashless.catalog.application.dto

import java.util.Date
import java.util.UUID

data class ProductOutputDto(
  var id: UUID? = null,
  var name: String? = null,
  var description: String? = null,
  var brand: String? = null,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

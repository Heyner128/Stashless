package me.heyner.stashless.catalog.application.dto

import java.util.Date
import java.util.UUID

data class OptionOutputDto(
  var id: UUID? = null,
  var name: String? = null,
  var values: Set<String>? = null,
  var createdAt: Date? = null,
  var updatedAt: Date? = null,
)

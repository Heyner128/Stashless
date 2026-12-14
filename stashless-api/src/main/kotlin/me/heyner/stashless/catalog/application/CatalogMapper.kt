package me.heyner.stashless.catalog.application

import me.heyner.stashless.catalog.application.dto.OptionOutputDto
import me.heyner.stashless.catalog.application.dto.ProductOutputDto
import me.heyner.stashless.catalog.domain.Option
import me.heyner.stashless.catalog.domain.Product
import org.mapstruct.Mapper
import org.mapstruct.Mapping

@Mapper(componentModel = "spring")
interface CatalogMapper {
  fun toDto(product: Product): ProductOutputDto

  @Mapping(target = "updatedAt", source = "updateAt") fun toDto(option: Option): OptionOutputDto
}

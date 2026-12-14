package me.heyner.stashless.catalog.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import java.util.UUID
import me.heyner.stashless.catalog.application.SKUService
import me.heyner.stashless.catalog.application.dto.SKUInputDto
import me.heyner.stashless.catalog.application.dto.SKUOutputDto
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@SecurityRequirement(name = "JWT token")
@Tag(name = "SKU")
@RestController
@RequestMapping("/users/{username}/products/{productUuid}/skus")
class SKUController(private val skuService: SKUService) {

  @GetMapping
  fun getSKUs(@PathVariable username: String, @PathVariable productUuid: UUID): List<SKUOutputDto> =
    skuService.getSkus(username, productUuid)

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  fun createSKU(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
    @Valid @RequestBody skuDto: SKUInputDto,
  ): SKUOutputDto = skuService.saveAndMapSKU(username, productUuid, skuDto)

  @PutMapping
  fun updateSKUs(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
    @RequestBody @Valid skuDtos: List<SKUInputDto>,
  ): List<SKUOutputDto> = skuService.updateSkus(username, productUuid, skuDtos)
}

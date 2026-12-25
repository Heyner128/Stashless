package me.heyner.stashless.catalog.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import me.heyner.stashless.catalog.application.SKUService
import me.heyner.stashless.catalog.application.dto.SKUOutputDto
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/** SKUs are changed with their product (`PUT /products/{id}`); this lists them all. */
@SecurityRequirement(name = "JWT token")
@Tag(name = "SKU")
@RestController
@RequestMapping("/users/{username}/skus")
class SKUController(private val skuService: SKUService) {

  @GetMapping
  fun getSKUs(@PathVariable username: String): List<SKUOutputDto> = skuService.getSkus(username)
}

package me.heyner.stashless.catalog.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import java.util.UUID
import me.heyner.stashless.catalog.application.ProductService
import me.heyner.stashless.catalog.application.dto.ProductInputDto
import me.heyner.stashless.catalog.application.dto.ProductOutputDto
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@SecurityRequirement(name = "JWT token")
@Tag(name = "Products")
@RestController
@RequestMapping("/users/{username}/products")
class ProductController(private val productService: ProductService) {

  @GetMapping
  fun getAllProducts(@PathVariable username: String): List<ProductOutputDto> =
    productService.getProducts(username)

  @GetMapping("/{productUuid}")
  fun getProduct(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
  ): ProductOutputDto = productService.getProduct(username, productUuid)

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  fun createProduct(
    @RequestBody @Valid productDto: ProductInputDto,
    @PathVariable username: String,
  ): ProductOutputDto = productService.createProduct(username, productDto)

  @PutMapping("/{productUuid}")
  fun updateProduct(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
    @RequestBody @Valid productDto: ProductInputDto,
  ): ProductOutputDto = productService.updateProduct(username, productUuid, productDto)

  @DeleteMapping("/{productUuid}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  fun deleteProduct(@PathVariable username: String, @PathVariable productUuid: UUID) {
    productService.deleteProduct(username, productUuid)
  }
}

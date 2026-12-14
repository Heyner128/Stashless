package me.heyner.stashless.catalog.application

import java.util.UUID
import me.heyner.stashless.catalog.application.dto.ProductInputDto
import me.heyner.stashless.catalog.application.dto.ProductOutputDto
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.shared.domain.EntityInUseException
import me.heyner.stashless.shared.domain.EntityNotFoundException
import org.modelmapper.ModelMapper
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class ProductService(
  private val productRepository: ProductRepository,
  private val optionRepository: OptionRepository,
  private val skuRepository: SKURepository,
  private val inventoryRepository: InventoryRepository,
  private val userService: UserService,
) {
  private val modelMapper = ModelMapper()

  fun getProducts(username: String): List<ProductOutputDto> {
    val products = productRepository.findByUserId(userService.idOf(username))
    logger.info("{} products found for user {}", products.size, username)
    return products.map { modelMapper.map(it, ProductOutputDto::class.java) }
  }

  fun createProduct(username: String, productDto: ProductInputDto): ProductOutputDto {
    val product =
      Product(
        userService.idOf(username),
        productDto.name,
        productDto.description,
        productDto.brand,
      )
    val savedProduct = productRepository.save(product)
    logger.info("{} Product successfully created", product.name)
    return modelMapper.map(savedProduct, ProductOutputDto::class.java)
  }

  fun getProduct(username: String, uuid: UUID): ProductOutputDto =
    modelMapper.map(findOwnedProduct(username, uuid), ProductOutputDto::class.java)

  fun updateProduct(username: String, uuid: UUID, productDto: ProductInputDto): ProductOutputDto {
    val product = findOwnedProduct(username, uuid)
    product.update(productDto.name, productDto.description, productDto.brand)
    logger.info("{} Product successfully updated", product.name)
    return modelMapper.map(productRepository.save(product), ProductOutputDto::class.java)
  }

  /**
   * Removes the product with its options and SKUs.
   *
   * @throws EntityInUseException if any of its SKUs is stocked in an inventory
   */
  fun deleteProduct(username: String, uuid: UUID) {
    val product = findOwnedProduct(username, uuid)
    val skus = skuRepository.findByProductId(uuid)
    val skuIds = skus.map { it.id!! }
    if (skuIds.isNotEmpty() && inventoryRepository.existsBySkuIdIn(skuIds)) {
      throw EntityInUseException("Product ${product.name} is stocked in an inventory")
    }
    skuRepository.deleteAll(skus)
    optionRepository.deleteAll(optionRepository.findByProductId(uuid))
    productRepository.delete(product)
    logger.info("{} Product successfully deleted", uuid)
  }

  /**
   * Loads a product only if it belongs to [username]; a foreign id is "not found".
   *
   * @throws EntityNotFoundException if there is no such product for this user
   */
  fun findOwnedProduct(username: String, uuid: UUID): Product =
    productRepository.findByIdAndUserId(uuid, userService.idOf(username))
      ?: throw EntityNotFoundException("Product not found")

  companion object {
    private val logger = LoggerFactory.getLogger(ProductService::class.java)
  }
}

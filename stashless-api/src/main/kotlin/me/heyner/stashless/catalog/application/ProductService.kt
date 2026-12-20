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
  private val catalogMapper: CatalogMapper,
) {

  fun getProducts(username: String): List<ProductOutputDto> {
    val userId = userService.idOf(username)
    val products = productRepository.findByUserId(userId)
    logger.info("{} products found for user {}", products.size, username)
    if (products.isEmpty()) return emptyList()
    val skusByProduct =
      skuRepository.findByProductIdIn(products.map { it.id!! }).groupBy { it.productId }
    val onHandBySku = HashMap<UUID, Int>()
    inventoryRepository.findByUserId(userId).forEach { inventory ->
      inventory.items.forEach { (skuId, quantity) -> onHandBySku.merge(skuId, quantity, Int::plus) }
    }
    return products.map { product ->
      val skus = skusByProduct[product.id].orEmpty()
      catalogMapper.toDto(product).apply {
        variants = skus.size
        onHand = skus.sumOf { onHandBySku[it.id] ?: 0 }
      }
    }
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
    return catalogMapper.toDto(savedProduct)
  }

  fun getProduct(username: String, uuid: UUID): ProductOutputDto =
    catalogMapper.toDto(findOwnedProduct(username, uuid))

  fun updateProduct(username: String, uuid: UUID, productDto: ProductInputDto): ProductOutputDto {
    val product = findOwnedProduct(username, uuid)
    product.update(productDto.name, productDto.description, productDto.brand)
    logger.info("{} Product successfully updated", product.name)
    return catalogMapper.toDto(productRepository.save(product))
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
      throw EntityInUseException("error.product.inUse", product.name)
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
      ?: throw EntityNotFoundException("error.product.notFound")

  companion object {
    private val logger = LoggerFactory.getLogger(ProductService::class.java)
  }
}

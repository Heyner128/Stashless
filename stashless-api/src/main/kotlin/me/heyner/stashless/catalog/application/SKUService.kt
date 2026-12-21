package me.heyner.stashless.catalog.application

import java.util.UUID
import me.heyner.stashless.catalog.application.dto.SKUInputDto
import me.heyner.stashless.catalog.application.dto.SKUOutputDto
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.Product
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.shared.domain.EntityInUseException
import me.heyner.stashless.shared.domain.EntityNotFoundException
import org.slf4j.LoggerFactory
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class SKUService(
  private val skuRepository: SKURepository,
  private val optionRepository: OptionRepository,
  private val inventoryRepository: InventoryRepository,
  private val productService: ProductService,
) {

  /** Creates a SKU for an already owner-checked product. */
  fun createSKU(product: Product, skuDto: SKUInputDto): SKU {
    val sku =
      SKU(product.id!!, skuDto.name, skuDto.costPrice, skuDto.marginPercentage, skuDto.reorderPoint)
    select(sku, skuDto.options)
    return skuRepository.save(sku).also { logger.info("SKU created: {}", it) }
  }

  fun saveAndMapSKU(username: String, productUuid: UUID, skuDto: SKUInputDto): SKUOutputDto {
    val sku = createSKU(productService.findOwnedProduct(username, productUuid), skuDto)
    return toDto(sku, optionNames(listOf(sku)))
  }

  /** Unscoped lookup: callers must already have established the caller may access this SKU. */
  fun getSKU(skuUuid: UUID): SKU =
    skuRepository.findByIdOrNull(skuUuid) ?: throw EntityNotFoundException("error.sku.notFound")

  /**
   * Unscoped update (see [getSKU]). Options, when present, replace the current selection.
   *
   * @throws IllegalArgumentException if the request tries to move the SKU to another product
   */
  fun updateSKU(skuUuid: UUID, skuDto: SKUInputDto): SKU {
    val sku = getSKU(skuUuid)
    require(skuDto.productUuid == sku.productId) { "A SKU can't be moved to another product" }
    sku.update(skuDto.name, skuDto.costPrice, skuDto.marginPercentage, skuDto.reorderPoint)
    skuDto.options?.let {
      sku.clearSelections()
      select(sku, it)
    }
    logger.info("Updating SKU: {}", sku)
    return skuRepository.save(sku)
  }

  fun getSkus(username: String, productUuid: UUID): List<SKUOutputDto> {
    productService.findOwnedProduct(username, productUuid)
    val skus = skuRepository.findByProductId(productUuid)
    logger.info("SKUs {} found", skus.size)
    return toDtos(skus)
  }

  /**
   * Replaces all SKUs of the product.
   *
   * @throws EntityInUseException if any current SKU is stocked in an inventory
   */
  fun updateSkus(
    username: String,
    productUuid: UUID,
    skuDtos: List<SKUInputDto>,
  ): List<SKUOutputDto> {
    val product = productService.findOwnedProduct(username, productUuid)
    val current = skuRepository.findByProductId(productUuid)
    val currentIds = current.map { it.id!! }
    if (currentIds.isNotEmpty() && inventoryRepository.existsBySkuIdIn(currentIds)) {
      throw EntityInUseException("error.product.skuInUse")
    }
    skuRepository.deleteAll(current)
    return toDtos(skuDtos.map { createSKU(product, it) })
  }

  /** Option id → option name for every option any of the given SKUs refers to; one query. */
  fun optionNames(skus: Collection<SKU>): Map<UUID, String> {
    val optionIds = skus.flatMapTo(HashSet()) { it.options.keys }
    if (optionIds.isEmpty()) return emptyMap()
    return optionRepository.findAllById(optionIds).associate { it.id!! to it.name }
  }

  /** Applies option-name → value choices, validated against the product's options. */
  private fun select(sku: SKU, choicesByOptionName: Map<String, String>?) {
    if (choicesByOptionName.isNullOrEmpty()) return
    val options = optionRepository.findByProductId(sku.productId)
    choicesByOptionName.forEach { (optionName, value) ->
      val option =
        options.find { it.name == optionName }
          ?: throw EntityNotFoundException("error.option.notFound", optionName)
      sku.select(option, value)
    }
  }

  private fun toDtos(skus: List<SKU>): List<SKUOutputDto> {
    val names = optionNames(skus)
    return skus.map { toDto(it, names) }
  }

  companion object {
    private val logger = LoggerFactory.getLogger(SKUService::class.java)

    /** Option name → chosen value, for output. */
    fun selectionsByName(sku: SKU, optionNames: Map<UUID, String>): Map<String, String> =
      sku.options.entries
        .mapNotNull { (optionId, value) -> optionNames[optionId]?.let { it to value } }
        .toMap()

    private fun toDto(sku: SKU, optionNames: Map<UUID, String>) =
      SKUOutputDto(
        id = sku.id,
        productUuid = sku.productId,
        name = sku.name,
        costPrice = sku.costPrice,
        marginPercentage = sku.marginPercentage,
        options = selectionsByName(sku, optionNames),
        reorderPoint = sku.reorderPoint,
        createdAt = sku.createdAt,
        updatedAt = sku.updateAt,
      )
  }
}

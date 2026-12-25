package me.heyner.stashless.catalog.application

import java.util.UUID
import me.heyner.stashless.catalog.application.dto.SKUInputDto
import me.heyner.stashless.catalog.application.dto.SKUOutputDto
import me.heyner.stashless.catalog.domain.Option
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.ProductRepository
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.shared.domain.EntityInUseException
import me.heyner.stashless.shared.domain.EntityNotFoundException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/** A user's SKUs: the catalog's sellable versions of their products. */
@Service
@Transactional
class SKUService(
  private val skuRepository: SKURepository,
  private val optionRepository: OptionRepository,
  private val productRepository: ProductRepository,
  private val inventoryRepository: InventoryRepository,
  private val userService: UserService,
) {

  /** Every SKU of the user's products, to pick from when stocking an inventory. */
  @Transactional(readOnly = true)
  fun getSkus(username: String): List<SKUOutputDto> {
    val products = productRepository.findByUserId(userService.idOf(username))
    if (products.isEmpty()) return emptyList()
    return toDtos(skuRepository.findByProductIdIn(products.map { it.id!! }))
  }

  /**
   * The user's SKUs with these ids.
   *
   * @throws EntityNotFoundException if one doesn't exist or belongs to another user
   */
  @Transactional(readOnly = true)
  fun findOwnedSkus(username: String, ids: Collection<UUID>): Map<UUID, SKU> {
    if (ids.isEmpty()) return emptyMap()
    val skus = skuRepository.findAllById(ids.toSet())
    val userId = userService.idOf(username)
    val ownedProducts =
      productRepository
        .findAllById(skus.map { it.productId }.toSet())
        .filter { it.userId == userId }
        .mapTo(HashSet()) { it.id }
    val owned = skus.filter { it.productId in ownedProducts }.associateBy { it.id!! }
    if (!owned.keys.containsAll(ids)) throw EntityNotFoundException("error.sku.notFound")
    return owned
  }

  /**
   * Makes the product's SKUs match [dtos]: with an id → changed, without → created, absent →
   * deleted. Choices are validated against the product's current [options].
   *
   * @throws EntityInUseException if a SKU to delete is stocked in an inventory
   */
  fun replaceSkus(productId: UUID, options: List<Option>, dtos: List<SKUInputDto>) {
    val current = skuRepository.findByProductId(productId).associateBy { it.id!! }
    val kept = dtos.mapNotNullTo(HashSet()) { it.id }
    val removed = current.values.filter { it.id !in kept }
    if (removed.isNotEmpty() && inventoryRepository.existsBySkuIdIn(removed.map { it.id!! })) {
      throw EntityInUseException("error.product.skuInUse")
    }
    skuRepository.deleteAll(removed)
    dtos.forEach { dto ->
      val sku =
        dto.id?.let { current[it] ?: throw EntityNotFoundException("error.sku.notFound") }
          ?: SKU(productId, dto.name, dto.costPrice, dto.marginPercentage)
      sku.update(dto.name, dto.costPrice, dto.marginPercentage)
      sku.clearSelections()
      dto.options.orEmpty().forEach { (optionName, value) ->
        val option =
          options.find { it.name == optionName }
            ?: throw EntityNotFoundException("error.option.notFound", optionName)
        sku.select(option, value)
      }
      skuRepository.save(sku)
    }
  }

  /** Maps SKUs with their product and option names, in two queries. */
  fun toDtos(skus: Collection<SKU>): List<SKUOutputDto> {
    val productNames =
      productRepository.findAllById(skus.map { it.productId }.toSet()).associate {
        it.id!! to it.name
      }
    val optionNames = optionNames(skus)
    return skus.map {
      SKUOutputDto(
        id = it.id,
        productUuid = it.productId,
        productName = productNames[it.productId],
        name = it.name,
        costPrice = it.costPrice,
        marginPercentage = it.marginPercentage,
        options = selectionsByName(it, optionNames),
      )
    }
  }

  /** Option id → option name for every option any of the given SKUs refers to; one query. */
  fun optionNames(skus: Collection<SKU>): Map<UUID, String> {
    val optionIds = skus.flatMapTo(HashSet()) { it.options.keys }
    if (optionIds.isEmpty()) return emptyMap()
    return optionRepository.findAllById(optionIds).associate { it.id!! to it.name }
  }

  companion object {
    /** Option name → chosen value, for output. */
    fun selectionsByName(sku: SKU, optionNames: Map<UUID, String>): Map<String, String> =
      sku.options.entries
        .mapNotNull { (optionId, value) -> optionNames[optionId]?.let { it to value } }
        .toMap()
  }
}

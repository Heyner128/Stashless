package me.heyner.stashless.inventory.application

import java.util.UUID
import me.heyner.stashless.catalog.application.ProductService
import me.heyner.stashless.catalog.application.SKUService
import me.heyner.stashless.catalog.application.dto.SKUInputDto
import me.heyner.stashless.catalog.domain.SKU
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.application.UserService
import me.heyner.stashless.inventory.application.dto.InventoryInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemOutputDto
import me.heyner.stashless.inventory.application.dto.InventoryOutputDto
import me.heyner.stashless.inventory.application.dto.MovementOutputDto
import me.heyner.stashless.inventory.application.dto.MovementPageDto
import me.heyner.stashless.inventory.domain.Inventory
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovementRepository
import me.heyner.stashless.shared.domain.EntityNotFoundException
import org.slf4j.LoggerFactory
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class InventoryService(
  private val inventoryRepository: InventoryRepository,
  private val skuRepository: SKURepository,
  private val skuService: SKUService,
  private val productService: ProductService,
  private val userService: UserService,
  private val movementRepository: StockMovementRepository,
) {

  /** A duplicate name surfaces as a `DataIntegrityViolationException` (409) on commit. */
  fun addInventory(username: String, inventoryInputDto: InventoryInputDto): InventoryOutputDto {
    val inventory =
      Inventory(userService.idOf(username), inventoryInputDto.name, inventoryInputDto.description)
    val savedInventory = inventoryRepository.save(inventory)
    logger.info("Inventory saved: {}", savedInventory)
    return toDto(savedInventory, emptyMap(), emptyMap())
  }

  fun updateInventory(
    username: String,
    uuid: UUID,
    inventoryInputDto: InventoryInputDto,
  ): InventoryOutputDto {
    val inventory = findInventory(username, uuid)
    inventory.update(inventoryInputDto.name, inventoryInputDto.description)
    logger.info("Inventory updated: {}", inventory)
    return toDtos(listOf(inventoryRepository.save(inventory))).first()
  }

  fun getInventoryItems(username: String, uuid: UUID): List<InventoryItemOutputDto> {
    val inventory = findInventory(username, uuid)
    val items = toDtos(listOf(inventory)).first().items!!
    logger.info("Retrieved {} items from inventory {}", items.size, uuid)
    return items
  }

  /** Creates a catalog SKU for the item and stocks it. */
  fun addInventoryItem(
    username: String,
    uuid: UUID,
    itemDto: InventoryItemInputDto,
  ): InventoryItemOutputDto {
    val inventory = findInventory(username, uuid)
    val sku =
      skuService.createSKU(
        productService.findOwnedProduct(username, itemDto.productUuid),
        toSkuInput(itemDto),
      )
    val skuId = sku.id!!
    inventory
      .stock(skuId, sku.name, itemDto.quantity, MovementReason.RECEIVED, username)
      ?.let(movementRepository::save)
    logger.info("Item {} added to inventory {}", sku.name, inventory.id)
    return toItemDto(sku, inventory.quantityOf(skuId), skuService.optionNames(listOf(sku)))
  }

  fun updateInventoryItem(
    username: String,
    uuid: UUID,
    itemUuid: UUID,
    itemDto: InventoryItemInputDto,
  ): InventoryItemOutputDto {
    val inventory = findInventory(username, uuid)
    inventory.quantityOf(itemUuid) // membership check before touching the SKU
    val sku = skuService.updateSKU(itemUuid, toSkuInput(itemDto))
    inventory
      .stock(itemUuid, sku.name, itemDto.quantity, MovementReason.ADJUSTED, username)
      ?.let(movementRepository::save)
    logger.info("Item {} updated in inventory {}", sku.name, inventory.id)
    return toItemDto(sku, inventory.quantityOf(itemUuid), skuService.optionNames(listOf(sku)))
  }

  /** Unstocks the item, keeping its history, and deletes its SKU. */
  fun deleteInventoryItem(username: String, uuid: UUID, itemUuid: UUID) {
    val inventory = findInventory(username, uuid)
    val skuName = skuRepository.findById(itemUuid).map { it.name }.orElse("")
    inventory.unstock(itemUuid, skuName, username)?.let(movementRepository::save)
    skuRepository.deleteById(itemUuid)
    logger.info("Item {} removed from inventory {}", itemUuid, inventory.id)
  }

  /** Deletes the inventory and the SKUs it stocked. */
  fun deleteInventory(username: String, uuid: UUID) {
    val inventory = findInventory(username, uuid)
    val skuIds = inventory.skuIds().toSet()
    movementRepository.deleteByInventoryId(uuid)
    inventoryRepository.delete(inventory)
    skuRepository.deleteAllById(skuIds)
    logger.info("Inventory deleted: {}", uuid)
  }

  fun getInventory(username: String, uuid: UUID): InventoryOutputDto =
    toDtos(listOf(findInventory(username, uuid))).first()

  fun getInventoriesByUsername(username: String): List<InventoryOutputDto> {
    val inventories = inventoryRepository.findByUserId(userService.idOf(username))
    logger.info("Getting {} inventories for user {}", inventories.size, username)
    return toDtos(inventories)
  }

  /** The inventory's movements, newest first; only [skuId]'s when given. */
  @Transactional(readOnly = true)
  fun getMovements(
    username: String,
    uuid: UUID,
    skuId: UUID?,
    page: Int,
    size: Int,
  ): MovementPageDto {
    findInventory(username, uuid)
    val pageable = PageRequest.of(page.coerceAtLeast(0), size.coerceIn(1, MAX_PAGE_SIZE))
    val movements =
      if (skuId == null) movementRepository.findByInventoryIdOrderByCreatedAtDesc(uuid, pageable)
      else movementRepository.findByInventoryIdAndSkuIdOrderByCreatedAtDesc(uuid, skuId, pageable)
    return MovementPageDto(
      items =
        movements.content.map {
          MovementOutputDto(
            id = it.id,
            skuId = it.skuId,
            skuName = it.skuName,
            change = it.change,
            quantityAfter = it.quantityAfter,
            reason = it.reason,
            createdBy = it.createdBy,
            createdAt = it.createdAt,
          )
        },
      page = movements.number,
      totalPages = movements.totalPages,
    )
  }

  private fun findInventory(username: String, uuid: UUID): Inventory =
    inventoryRepository.findByIdAndUserId(uuid, userService.idOf(username))
      ?: throw EntityNotFoundException("error.inventory.notFound")

  /** Maps inventories loading all their SKUs and option names in two queries total. */
  private fun toDtos(inventories: List<Inventory>): List<InventoryOutputDto> {
    val skuIds = inventories.flatMapTo(HashSet()) { it.skuIds() }
    val skus =
      if (skuIds.isEmpty()) emptyMap()
      else skuRepository.findAllById(skuIds).associateBy { it.id!! }
    val optionNames = skuService.optionNames(skus.values)
    return inventories.map { toDto(it, skus, optionNames) }
  }

  companion object {
    private val logger = LoggerFactory.getLogger(InventoryService::class.java)
    private const val MAX_PAGE_SIZE = 100

    private fun toDto(
      inventory: Inventory,
      skus: Map<UUID, SKU>,
      optionNames: Map<UUID, String>,
    ): InventoryOutputDto {
      val items =
        inventory.items.mapNotNull { (skuId, quantity) ->
          skus[skuId]?.let { toItemDto(it, quantity, optionNames) }
        }
      return InventoryOutputDto(
        id = inventory.id,
        name = inventory.name,
        description = inventory.description,
        items = items,
        itemCount = items.size,
        onHand = items.sumOf { it.quantity },
        outOfStock = items.count { it.quantity <= 0 },
        createdAt = inventory.createdAt,
        updatedAt = inventory.updatedAt,
      )
    }

    private fun toItemDto(sku: SKU, quantity: Int, optionNames: Map<UUID, String>) =
      InventoryItemOutputDto(
        uuid = sku.id,
        productUuid = sku.productId,
        costPrice = sku.costPrice,
        marginPercentage = sku.marginPercentage,
        name = sku.name,
        options = SKUService.selectionsByName(sku, optionNames),
        quantity = quantity,
        reorderPoint = sku.reorderPoint,
      )

    private fun toSkuInput(item: InventoryItemInputDto) =
      SKUInputDto().apply {
        productUuid = item.productUuid
        costPrice = item.costPrice
        marginPercentage = item.marginPercentage
        name = item.name
        options = item.options
        reorderPoint = item.reorderPoint
      }
  }
}

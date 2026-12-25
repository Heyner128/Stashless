package me.heyner.stashless.inventory.application

import java.util.UUID
import me.heyner.stashless.catalog.application.SKUService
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
import me.heyner.stashless.inventory.domain.Item
import me.heyner.stashless.inventory.domain.MovementReason
import me.heyner.stashless.inventory.domain.StockMovementRepository
import me.heyner.stashless.inventory.domain.StockStatus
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
  private val userService: UserService,
  private val movementRepository: StockMovementRepository,
) {

  /**
   * Creates the inventory with its items, all or nothing. A duplicate name surfaces as a
   * `DataIntegrityViolationException` (409) on commit.
   */
  fun addInventory(username: String, inventoryInputDto: InventoryInputDto): InventoryOutputDto {
    val inventory =
      inventoryRepository.save(
        Inventory(userService.idOf(username), inventoryInputDto.name, inventoryInputDto.description)
      )
    inventoryInputDto.items?.let { setItems(username, inventory, it) }
    logger.info("Inventory saved: {}", inventory)
    return toDtos(listOf(inventory)).first()
  }

  /** Changes the inventory and, when given, sets its items, all or nothing. */
  fun updateInventory(
    username: String,
    uuid: UUID,
    inventoryInputDto: InventoryInputDto,
  ): InventoryOutputDto {
    val inventory = findInventory(username, uuid)
    inventory.update(inventoryInputDto.name, inventoryInputDto.description)
    inventoryInputDto.items?.let { setItems(username, inventory, it) }
    logger.info("Inventory updated: {}", inventory)
    return toDtos(listOf(inventoryRepository.save(inventory))).first()
  }

  /** Deletes the inventory and its history; its SKUs stay in the catalog. */
  fun deleteInventory(username: String, uuid: UUID) {
    val inventory = findInventory(username, uuid)
    movementRepository.deleteByInventoryId(uuid)
    inventoryRepository.delete(inventory)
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

  /**
   * Makes the inventory hold exactly [items]: new SKUs are received, changed quantities adjusted,
   * missing items removed, each change saved as a movement.
   */
  private fun setItems(username: String, inventory: Inventory, items: List<InventoryItemInputDto>) {
    val wanted = items.associateBy { it.skuId }
    val skus = skuService.findOwnedSkus(username, wanted.keys)
    val removed = inventory.skuIds() - wanted.keys
    val removedNames = skuRepository.findAllById(removed).associate { it.id!! to it.name }
    val movements =
      removed.mapNotNull { inventory.unstock(it, removedNames[it].orEmpty(), username) } +
        wanted.values.mapNotNull { item ->
          val reason =
            if (item.skuId in inventory.items) MovementReason.ADJUSTED else MovementReason.RECEIVED
          inventory
            .stock(item.skuId, skus.getValue(item.skuId).name, item.quantity, reason, username)
            .also { inventory.setReorderPoint(item.skuId, item.reorderPoint) }
        }
    movementRepository.saveAll(movements)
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
        inventory.items.mapNotNull { (skuId, item) ->
          skus[skuId]?.let { toItemDto(it, item, optionNames) }
        }
      return InventoryOutputDto(
        id = inventory.id,
        name = inventory.name,
        description = inventory.description,
        items = items,
        itemCount = items.size,
        onHand = items.sumOf { it.quantity },
        outOfStock = items.count { it.status == StockStatus.OUT },
        createdAt = inventory.createdAt,
        updatedAt = inventory.updatedAt,
      )
    }

    private fun toItemDto(sku: SKU, item: Item, optionNames: Map<UUID, String>) =
      InventoryItemOutputDto(
        skuId = sku.id,
        productUuid = sku.productId,
        name = sku.name,
        options = SKUService.selectionsByName(sku, optionNames),
        costPrice = sku.costPrice,
        marginPercentage = sku.marginPercentage,
        quantity = item.quantity,
        reorderPoint = item.reorderPoint,
        status = item.status,
      )
  }
}

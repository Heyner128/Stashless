package me.heyner.stashless.inventory.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import java.util.UUID
import me.heyner.stashless.inventory.application.InventoryService
import me.heyner.stashless.inventory.application.dto.InventoryInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemInputDto
import me.heyner.stashless.inventory.application.dto.InventoryItemOutputDto
import me.heyner.stashless.inventory.application.dto.InventoryOutputDto
import me.heyner.stashless.inventory.application.dto.MovementPageDto
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@SecurityRequirement(name = "JWT token")
@Tag(name = "Inventories")
@RestController
@RequestMapping("/users/{username}/inventory")
class InventoryController(private val inventoryService: InventoryService) {

  @GetMapping
  fun getMethodName(@PathVariable username: String): List<InventoryOutputDto> =
    inventoryService.getInventoriesByUsername(username)

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  fun createInventory(
    @PathVariable username: String,
    @RequestBody @Valid inventoryInputDto: InventoryInputDto,
  ): InventoryOutputDto = inventoryService.addInventory(username, inventoryInputDto)

  @GetMapping("/{inventoryUuid}")
  fun getInventory(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
  ): InventoryOutputDto = inventoryService.getInventory(username, inventoryUuid)

  @PutMapping("/{inventoryUuid}")
  fun updateInventory(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
    @RequestBody @Valid inventoryInputDto: InventoryInputDto,
  ): InventoryOutputDto =
    inventoryService.updateInventory(username, inventoryUuid, inventoryInputDto)

  @DeleteMapping("/{inventoryUuid}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  fun deleteInventory(@PathVariable username: String, @PathVariable inventoryUuid: UUID) {
    inventoryService.deleteInventory(username, inventoryUuid)
  }

  @GetMapping("/{inventoryUuid}/item")
  fun getInventoryItem(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
  ): List<InventoryItemOutputDto> = inventoryService.getInventoryItems(username, inventoryUuid)

  @PostMapping("/{inventoryUuid}/item")
  @ResponseStatus(HttpStatus.CREATED)
  fun addInventoryItem(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
    @RequestBody @Valid inventoryItemInputDto: InventoryItemInputDto,
  ): InventoryItemOutputDto =
    inventoryService.addInventoryItem(username, inventoryUuid, inventoryItemInputDto)

  @PutMapping("/{inventoryUuid}/item/{itemUuid}")
  fun updateInventoryItem(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
    @PathVariable itemUuid: UUID,
    @RequestBody @Valid inventoryItemInputDto: InventoryItemInputDto,
  ): InventoryItemOutputDto =
    inventoryService.updateInventoryItem(username, inventoryUuid, itemUuid, inventoryItemInputDto)

  /** The inventory's stock history, newest first; `sku` keeps one item's. */
  @GetMapping("/{inventoryUuid}/movements")
  fun getMovements(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
    @RequestParam(required = false) sku: UUID?,
    @RequestParam(defaultValue = "0") page: Int,
    @RequestParam(defaultValue = "50") size: Int,
  ): MovementPageDto = inventoryService.getMovements(username, inventoryUuid, sku, page, size)

  @DeleteMapping("/{inventoryUuid}/item/{itemUuid}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  fun deleteInventoryItem(
    @PathVariable username: String,
    @PathVariable inventoryUuid: UUID,
    @PathVariable itemUuid: UUID,
  ) {
    inventoryService.deleteInventoryItem(username, inventoryUuid, itemUuid)
  }
}

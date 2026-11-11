package me.heyner.stashless.inventory.interfaces;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import me.heyner.stashless.inventory.application.InventoryService;
import me.heyner.stashless.inventory.application.dto.InventoryInputDto;
import me.heyner.stashless.inventory.application.dto.InventoryItemInputDto;
import me.heyner.stashless.inventory.application.dto.InventoryItemOutputDto;
import me.heyner.stashless.inventory.application.dto.InventoryOutputDto;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@SecurityRequirement(name = "JWT token")
@Tag(name = "Inventories")
@RestController
@RequestMapping("/users/{username}/inventory")
public class InventoryController {

  private final InventoryService inventoryService;

  public InventoryController(InventoryService inventoryService) {
    this.inventoryService = inventoryService;
  }

  @GetMapping
  public List<InventoryOutputDto> getMethodName(@PathVariable String username) {
    return inventoryService.getInventoriesByUsername(username);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public InventoryOutputDto createInventory(
      @PathVariable String username, @RequestBody @Valid InventoryInputDto inventoryInputDto) {
    return inventoryService.addInventory(username, inventoryInputDto);
  }

  @GetMapping("/{inventoryUuid}")
  public InventoryOutputDto getInventory(@PathVariable UUID inventoryUuid) {
    return inventoryService.getInventory(inventoryUuid);
  }

  @PutMapping("/{inventoryUuid}")
  public InventoryOutputDto updateInventory(
      @PathVariable UUID inventoryUuid, @RequestBody @Valid InventoryInputDto inventoryInputDto) {
    return inventoryService.updateInventory(inventoryUuid, inventoryInputDto);
  }

  @DeleteMapping("/{inventoryUuid}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deleteInventory(@PathVariable UUID inventoryUuid) {
    inventoryService.deleteInventory(inventoryUuid);
  }

  @GetMapping("/{inventoryUuid}/item")
  public List<InventoryItemOutputDto> getInventoryItem(@PathVariable UUID inventoryUuid) {
    return inventoryService.getInventoryItems(inventoryUuid);
  }

  @PostMapping("/{inventoryUuid}/item")
  @ResponseStatus(HttpStatus.CREATED)
  public InventoryItemOutputDto addInventoryItem(
      @RequestBody @Valid InventoryItemInputDto inventoryItemInputDto,
      @PathVariable UUID inventoryUuid) {
    return inventoryService.addInventoryItem(inventoryUuid, inventoryItemInputDto);
  }

  @PutMapping("/{inventoryUuid}/item/{skuUuid}")
  public InventoryItemOutputDto updateInventoryItem(
      @PathVariable UUID inventoryUuid,
      @PathVariable UUID skuUuid,
      @RequestBody @Valid InventoryItemInputDto inventoryItemInputDto) {
    return inventoryService.updateInventoryItem(inventoryUuid, skuUuid, inventoryItemInputDto);
  }

  @DeleteMapping("/{inventoryUuid}/item/{skuUuid}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deleteInventoryItem(@PathVariable UUID inventoryUuid, @PathVariable UUID skuUuid) {
    inventoryService.deleteInventoryItem(inventoryUuid, skuUuid);
  }
}

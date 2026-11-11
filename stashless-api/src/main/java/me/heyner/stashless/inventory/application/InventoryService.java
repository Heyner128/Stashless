package me.heyner.stashless.inventory.application;

import jakarta.transaction.Transactional;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import me.heyner.stashless.catalog.application.SKUService;
import me.heyner.stashless.catalog.application.dto.SKUInputDto;
import me.heyner.stashless.catalog.domain.SKU;
import me.heyner.stashless.catalog.domain.SKURepository;
import me.heyner.stashless.identity.application.UserService;
import me.heyner.stashless.inventory.application.dto.InventoryInputDto;
import me.heyner.stashless.inventory.application.dto.InventoryItemInputDto;
import me.heyner.stashless.inventory.application.dto.InventoryItemOutputDto;
import me.heyner.stashless.inventory.application.dto.InventoryOutputDto;
import me.heyner.stashless.inventory.domain.Inventory;
import me.heyner.stashless.inventory.domain.InventoryRepository;
import me.heyner.stashless.shared.domain.EntityNotFoundException;
import me.heyner.stashless.shared.domain.ExistingEntityException;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class InventoryService {

  private static final Logger logger = LoggerFactory.getLogger(InventoryService.class);

  private final InventoryRepository inventoryRepository;

  private final SKUService skuService;

  private final UserService userService;

  private final ModelMapper modelMapper = new ModelMapper();
  private final SKURepository skuRepository;

  public InventoryService(
      InventoryRepository inventoryRepository,
      SKUService skuService,
      UserService userService,
      SKURepository skuRepository) {
    this.inventoryRepository = inventoryRepository;
    this.skuService = skuService;
    this.userService = userService;
    this.skuRepository = skuRepository;
  }

  public InventoryOutputDto addInventory(String username, InventoryInputDto inventoryInputDto) {
    try {
      Inventory inventory =
          new Inventory(
              userService.loadUserByUsername(username),
              inventoryInputDto.getName(),
              inventoryInputDto.getDescription());
      Inventory savedInventory = inventoryRepository.save(inventory);
      logger.info("Inventory saved: {}", savedInventory);
      return modelMapper.map(savedInventory, InventoryOutputDto.class);
    } catch (DataIntegrityViolationException e) {
      logger.error("Inventory already exists: {}", e.getMessage());
      throw new ExistingEntityException(inventoryInputDto.getName());
    }
  }

  public InventoryOutputDto updateInventory(UUID uuid, InventoryInputDto inventoryInputDto)
      throws EntityNotFoundException {
    Inventory inventory = findInventory(uuid);
    inventory.update(inventoryInputDto.getName(), inventoryInputDto.getDescription());
    Inventory savedInventory = inventoryRepository.save(inventory);
    logger.info("Inventory updated: {}", inventory);
    return modelMapper.map(savedInventory, InventoryOutputDto.class);
  }

  public List<InventoryItemOutputDto> getInventoryItems(UUID uuid) {
    Inventory inventory = findInventory(uuid);
    List<InventoryItemOutputDto> items =
        inventory.getItems().entrySet().stream()
            .map(item -> mapInventoryItem(item.getKey(), item.getValue()))
            .toList();
    logger.info("Retrieved {} items from inventory {}", items.size(), uuid);
    return items;
  }

  @Transactional
  public InventoryItemOutputDto addInventoryItem(
      UUID uuid, InventoryItemInputDto inventoryItemInputDto) {
    Inventory inventory = findInventory(uuid);
    SKU sku =
        skuService.saveSKU(
            inventoryItemInputDto.getProductUuid(), toSkuInput(inventoryItemInputDto));
    inventory.stock(sku, inventoryItemInputDto.getQuantity());
    logger.info("Item {} added to inventory {}", sku.getName(), inventory.getId());
    return mapInventoryItem(sku, inventory.quantityOf(sku));
  }

  @Transactional
  public InventoryItemOutputDto updateInventoryItem(
      UUID uuid, UUID itemUuid, InventoryItemInputDto inventoryItemInputDto) {
    Inventory inventory = findInventory(uuid);
    SKU sku = skuService.updateSKU(itemUuid, toSkuInput(inventoryItemInputDto));
    inventory.stock(sku, inventoryItemInputDto.getQuantity());
    logger.info("Item {} updated in inventory {}", sku.getName(), inventory.getId());
    return mapInventoryItem(sku, inventory.quantityOf(sku));
  }

  @Transactional
  public void deleteInventoryItem(UUID uuid, UUID skuUuid) {
    Inventory inventory = findInventory(uuid);
    SKU sku = skuService.getSKU(skuUuid);
    inventory.unstock(sku);
    skuRepository.delete(sku);
    logger.info("Item {} removed from inventory {}", sku.getName(), inventory.getId());
  }

  public void deleteInventory(UUID uuid) {
    inventoryRepository.deleteById(uuid);
    logger.info("Inventory deleted: {}", uuid);
  }

  public InventoryOutputDto getInventory(UUID uuid) {
    return modelMapper.map(findInventory(uuid), InventoryOutputDto.class);
  }

  public List<InventoryOutputDto> getInventoriesByUsername(String username)
      throws UsernameNotFoundException {
    userService.loadUserByUsername(username);
    List<Inventory> inventories = inventoryRepository.findByUser_username(username);
    logger.info("Getting {} inventories for user {}", inventories.size(), username);
    return inventories.stream()
        .map(inventory -> modelMapper.map(inventory, InventoryOutputDto.class))
        .toList();
  }

  private Inventory findInventory(UUID uuid) {
    return inventoryRepository
        .findById(uuid)
        .orElseThrow(() -> new EntityNotFoundException("Inventory not found"));
  }

  private static SKUInputDto toSkuInput(InventoryItemInputDto item) {
    return new SKUInputDto()
        .setProductUuid(item.getProductUuid())
        .setCostPrice(item.getCostPrice())
        .setAmountAvailable(item.getAmountAvailable())
        .setMarginPercentage(item.getMarginPercentage())
        .setName(item.getName())
        .setOptions(item.getOptions());
  }

  private static InventoryItemOutputDto mapInventoryItem(SKU sku, int quantity) {
    InventoryItemOutputDto dto = new InventoryItemOutputDto();
    dto.setUuid(sku.getId());
    if (sku.getProduct() != null && sku.getProduct().getId() != null) {
      dto.setProductUuid(sku.getProduct().getId());
    }
    dto.setCostPrice(sku.getCostPrice());
    dto.setAmountAvailable(sku.getAmountAvailable());
    dto.setMarginPercentage(sku.getMarginPercentage());
    dto.setName(sku.getName());
    if (!sku.getOptions().isEmpty()) {
      dto.setOptions(
          sku.getOptions().entrySet().stream()
              .collect(
                  Collectors.toMap(
                      e -> e.getKey().getName(),
                      e ->
                          e.getValue().getOptionValue() == null
                              ? "NO_VALUE"
                              : e.getValue().getOptionValue())));
    }
    dto.setQuantity(quantity);
    return dto;
  }
}

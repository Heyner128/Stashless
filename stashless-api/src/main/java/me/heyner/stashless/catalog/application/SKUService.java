package me.heyner.stashless.catalog.application;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Map.Entry;
import java.util.UUID;
import java.util.stream.Collectors;
import me.heyner.stashless.catalog.application.dto.SKUInputDto;
import me.heyner.stashless.catalog.application.dto.SKUOutputDto;
import me.heyner.stashless.catalog.domain.Option;
import me.heyner.stashless.catalog.domain.OptionRepository;
import me.heyner.stashless.catalog.domain.OptionValue;
import me.heyner.stashless.catalog.domain.Product;
import me.heyner.stashless.catalog.domain.ProductRepository;
import me.heyner.stashless.catalog.domain.SKU;
import me.heyner.stashless.catalog.domain.SKURepository;
import me.heyner.stashless.shared.domain.EntityNotFoundException;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class SKUService {

  private final SKURepository skuRepository;
  private final ProductRepository productRepository;
  private final OptionRepository optionRepository;
  Logger logger = LoggerFactory.getLogger(SKUService.class);
  ModelMapper modelMapper = new ModelMapper();

  public SKUService(
      SKURepository skuRepository,
      OptionRepository optionRepository,
      ProductRepository productRepository) {
    this.skuRepository = skuRepository;
    this.optionRepository = optionRepository;
    this.productRepository = productRepository;
    modelMapper
        .typeMap(SKU.class, SKUOutputDto.class)
        .addMappings(
            mapper ->
                mapper
                    .using(
                        ctx ->
                            ((Map<Option, OptionValue>) ctx.getSource())
                                .entrySet().stream()
                                    .collect(
                                        Collectors.toMap(
                                            e -> e.getKey().getName(),
                                            e -> e.getValue().getOptionValue())))
                    .map(SKU::getOptions, SKUOutputDto::setOptions));
    modelMapper
        .typeMap(SKU.class, SKUOutputDto.class)
        .addMappings(
            mapper ->
                mapper
                    .using(ctx -> ((Product) ctx.getSource()).getId())
                    .map(SKU::getProduct, SKUOutputDto::setProductUuid));
  }

  private SKU joinProduct(SKU sku, UUID productUuid) throws EntityNotFoundException {
    Product product =
        productRepository
            .findById(productUuid)
            .orElseThrow(() -> new EntityNotFoundException("Product not found"));

    return sku.setProduct(product);
  }

  private SKU joinOptions(SKU sku, UUID productId, Map<String, String> optionValueNames) {
    Map<Option, OptionValue> options = new HashMap<>();

    for (Entry<String, String> entry : optionValueNames.entrySet()) {
      Option option =
          optionRepository
              .findByNameAndProductId(productId, entry.getKey())
              .orElseThrow(() -> new EntityNotFoundException("Option not found"));
      if (option.getValues() != null && !option.getValues().isEmpty()) {
        OptionValue optionValue =
            option.getValues().stream()
                .filter(
                    ov ->
                        ov.getOptionValue() != null && ov.getOptionValue().equals(entry.getValue()))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Option value not found"));

        options.put(option, optionValue);
      }
    }
    return sku.setOptions(options);
  }

  public SKU saveSKU(UUID productUuid, SKUInputDto skuDto) throws EntityNotFoundException {
    SKU sku = modelMapper.map(skuDto, SKU.class);
    sku = joinProduct(sku, productUuid);
    Map<String, String> options = skuDto.getOptions();
    if (options != null) {
      sku = joinOptions(sku, productUuid, options);
    }

    logger.info("Creating SKU: {}", sku);

    sku = skuRepository.save(sku);

    logger.info("SKU created: {}", sku);

    return sku;
  }

  public SKUOutputDto saveAndMapSKU(UUID productUuid, SKUInputDto skuDto)
      throws EntityNotFoundException {

    SKU sku = saveSKU(productUuid, skuDto);
    return modelMapper.map(sku, SKUOutputDto.class);
  }

  public SKU getSKU(UUID skuUuid) throws EntityNotFoundException {
    return skuRepository
        .findById(skuUuid)
        .orElseThrow(() -> new EntityNotFoundException("SKU not found"));
  }

  public SKU updateSKU(UUID skuUuid, SKUInputDto skuDto) throws EntityNotFoundException {
    SKU existingSku = getSKU(skuUuid);

    existingSku = joinProduct(existingSku, skuDto.getProductUuid());
    if (existingSku.getProduct() != null
        && existingSku.getProduct().getId() != null
        && skuDto.getOptions() != null) {
      existingSku = joinOptions(existingSku, existingSku.getProduct().getId(), skuDto.getOptions());
    }

    logger.info("Updating SKU: {}", existingSku);
    return skuRepository.save(existingSku);
  }

  public List<SKUOutputDto> getSkus(UUID productUuid) throws EntityNotFoundException {
    List<SKU> skus = skuRepository.findByProductId(productUuid);
    logger.info("SKUs {} found", skus.size());
    return skus.stream().map(sku -> modelMapper.map(sku, SKUOutputDto.class)).toList();
  }

  public List<SKUOutputDto> updateSkus(UUID productUuid, List<SKUInputDto> skuDtos)
      throws EntityNotFoundException {
    List<SKU> skus = skuRepository.findByProductId(productUuid);

    skuRepository.deleteAll(skus);

    List<SKU> savedSkus = new ArrayList<>();

    for (SKUInputDto skuDto : skuDtos) {

      SKU newSku = modelMapper.map(skuDto, SKU.class);
      newSku = joinProduct(newSku, productUuid);
      if (skuDto.getOptions() != null) {
        newSku = joinOptions(newSku, productUuid, skuDto.getOptions());
      }
      skuRepository.save(newSku);
      logger.info("SKU updated: {}", newSku);
      savedSkus.add(newSku);
    }

    return savedSkus.stream().map(sku -> modelMapper.map(sku, SKUOutputDto.class)).toList();
  }
}

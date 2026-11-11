package me.heyner.stashless.catalog.application;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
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
import org.jspecify.annotations.Nullable;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class SKUService {

  private static final Logger logger = LoggerFactory.getLogger(SKUService.class);

  private final SKURepository skuRepository;
  private final ProductRepository productRepository;
  private final OptionRepository optionRepository;
  private final ModelMapper modelMapper = new ModelMapper();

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

  public SKU saveSKU(UUID productUuid, SKUInputDto skuDto) throws EntityNotFoundException {
    SKU sku = skuRepository.save(newSKU(findProduct(productUuid), skuDto));
    logger.info("SKU created: {}", sku);
    return sku;
  }

  public SKUOutputDto saveAndMapSKU(UUID productUuid, SKUInputDto skuDto)
      throws EntityNotFoundException {
    return modelMapper.map(saveSKU(productUuid, skuDto), SKUOutputDto.class);
  }

  public SKU getSKU(UUID skuUuid) throws EntityNotFoundException {
    return skuRepository
        .findById(skuUuid)
        .orElseThrow(() -> new EntityNotFoundException("SKU not found"));
  }

  public SKU updateSKU(UUID skuUuid, SKUInputDto skuDto) throws EntityNotFoundException {
    SKU sku = getSKU(skuUuid);
    sku.update(
        skuDto.getName(),
        skuDto.getCostPrice(),
        skuDto.getAmountAvailable(),
        skuDto.getMarginPercentage());
    if (skuDto.getOptions() != null) {
      sku.selectOptions(
          resolveOptions(Objects.requireNonNull(sku.getProduct()), skuDto.getOptions()));
    }
    logger.info("Updating SKU: {}", sku);
    return skuRepository.save(sku);
  }

  public List<SKUOutputDto> getSkus(UUID productUuid) throws EntityNotFoundException {
    List<SKU> skus = skuRepository.findByProductId(productUuid);
    logger.info("SKUs {} found", skus.size());
    return skus.stream().map(sku -> modelMapper.map(sku, SKUOutputDto.class)).toList();
  }

  public List<SKUOutputDto> updateSkus(UUID productUuid, List<SKUInputDto> skuDtos)
      throws EntityNotFoundException {
    Product product = findProduct(productUuid);
    skuRepository.deleteAll(skuRepository.findByProductId(productUuid));
    return skuDtos.stream()
        .map(dto -> skuRepository.save(newSKU(product, dto)))
        .map(sku -> modelMapper.map(sku, SKUOutputDto.class))
        .toList();
  }

  private SKU newSKU(Product product, SKUInputDto dto) {
    SKU sku =
        new SKU(
            product,
            dto.getName(),
            dto.getCostPrice(),
            dto.getAmountAvailable(),
            dto.getMarginPercentage());
    sku.selectOptions(resolveOptions(product, dto.getOptions()));
    return sku;
  }

  /** Resolves option names to the product's {@link Option}s, keeping the requested value names. */
  private Map<Option, String> resolveOptions(
      Product product, @Nullable Map<String, String> optionValueNames) {
    Map<Option, String> choices = new LinkedHashMap<>();
    if (optionValueNames == null) {
      return choices;
    }
    UUID productId = Objects.requireNonNull(product.getId());
    optionValueNames.forEach(
        (optionName, valueName) ->
            choices.put(
                optionRepository
                    .findByNameAndProductId(productId, optionName)
                    .orElseThrow(() -> new EntityNotFoundException("Option not found")),
                valueName));
    return choices;
  }

  private Product findProduct(UUID productUuid) {
    return productRepository
        .findById(productUuid)
        .orElseThrow(() -> new EntityNotFoundException("Product not found"));
  }
}

package me.heyner.stashless.catalog.application;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import me.heyner.stashless.catalog.application.dto.OptionInputDto;
import me.heyner.stashless.catalog.application.dto.OptionOutputDto;
import me.heyner.stashless.catalog.domain.Option;
import me.heyner.stashless.catalog.domain.OptionRepository;
import me.heyner.stashless.catalog.domain.OptionValue;
import me.heyner.stashless.catalog.domain.Product;
import me.heyner.stashless.catalog.domain.ProductRepository;
import me.heyner.stashless.shared.domain.EntityNotFoundException;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class OptionService {

  private static final Logger logger = LoggerFactory.getLogger(OptionService.class);

  private final ProductRepository productRepository;

  private final OptionRepository optionRepository;

  private final ModelMapper modelMapper = new ModelMapper();

  public OptionService(ProductRepository productRepository, OptionRepository optionRepository) {
    this.productRepository = productRepository;
    this.optionRepository = optionRepository;
    modelMapper
        .typeMap(Option.class, OptionOutputDto.class)
        .addMappings(
            mapper ->
                mapper
                    .using(
                        ctx ->
                            ((Set<OptionValue>) ctx.getSource())
                                .stream()
                                    .map(OptionValue::getOptionValue)
                                    .collect(Collectors.toSet()))
                    .map(Option::getValues, OptionOutputDto::setValues));
  }

  public OptionOutputDto addOption(UUID productUuid, OptionInputDto optionDto)
      throws EntityNotFoundException {
    Option option = optionRepository.save(newOption(findProduct(productUuid), optionDto));
    logger.info("Adding option {} to product {}", option.getName(), productUuid);
    return modelMapper.map(option, OptionOutputDto.class);
  }

  public List<OptionOutputDto> getOptions(UUID productUuid) throws EntityNotFoundException {
    List<Option> options = optionRepository.findByProductId(productUuid);
    logger.info("Getting {} options for product {}", options.size(), productUuid);
    return options.stream().map(opt -> modelMapper.map(opt, OptionOutputDto.class)).toList();
  }

  public List<OptionOutputDto> updateOptions(UUID productUuid, List<OptionInputDto> optionsDto)
      throws EntityNotFoundException {
    Product product = findProduct(productUuid);
    optionRepository.deleteAll(optionRepository.findByProductId(productUuid));
    return optionsDto.stream()
        .map(dto -> optionRepository.save(newOption(product, dto)))
        .map(opt -> modelMapper.map(opt, OptionOutputDto.class))
        .toList();
  }

  private Product findProduct(UUID productUuid) {
    return productRepository
        .findById(productUuid)
        .orElseThrow(() -> new EntityNotFoundException("Not found"));
  }

  private static Option newOption(Product product, OptionInputDto dto) {
    Set<String> values = dto.getValues();
    return new Option(product, dto.getName(), values != null ? values : Set.of());
  }
}

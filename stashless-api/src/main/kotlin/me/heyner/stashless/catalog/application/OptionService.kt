package me.heyner.stashless.catalog.application

import java.util.UUID
import me.heyner.stashless.catalog.application.dto.OptionInputDto
import me.heyner.stashless.catalog.application.dto.OptionOutputDto
import me.heyner.stashless.catalog.domain.Option
import me.heyner.stashless.catalog.domain.OptionRepository
import me.heyner.stashless.catalog.domain.SKURepository
import org.modelmapper.ModelMapper
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
@Transactional
class OptionService(
  private val optionRepository: OptionRepository,
  private val skuRepository: SKURepository,
  private val productService: ProductService,
) {
  private val modelMapper = ModelMapper()

  fun addOption(username: String, productUuid: UUID, optionDto: OptionInputDto): OptionOutputDto {
    val productId = ownedProductId(username, productUuid)
    val option = optionRepository.save(newOption(productId, optionDto))
    logger.info("Adding option {} to product {}", option.name, productUuid)
    return modelMapper.map(option, OptionOutputDto::class.java)
  }

  fun getOptions(username: String, productUuid: UUID): List<OptionOutputDto> {
    val options = optionRepository.findByProductId(ownedProductId(username, productUuid))
    logger.info("Getting {} options for product {}", options.size, productUuid)
    return options.map { modelMapper.map(it, OptionOutputDto::class.java) }
  }

  /**
   * Makes the product's options match the request: same name → values replaced (id kept), absent →
   * deleted, new → created. SKU selections that no longer exist are dropped.
   */
  fun updateOptions(
    username: String,
    productUuid: UUID,
    optionsDto: List<OptionInputDto>,
  ): List<OptionOutputDto> {
    val productId = ownedProductId(username, productUuid)
    val existing = optionRepository.findByProductId(productId).associateByTo(HashMap()) { it.name }

    val options = optionsDto.map { dto ->
      val option =
        existing.remove(dto.name)?.apply { replaceValues(values(dto)) } ?: newOption(productId, dto)
      optionRepository.save(option)
    }
    optionRepository.deleteAll(existing.values)

    val skus = skuRepository.findByProductId(productId)
    skus.forEach { it.retainValidSelections(options) }
    skuRepository.saveAll(skus)

    return options.map { modelMapper.map(it, OptionOutputDto::class.java) }
  }

  private fun ownedProductId(username: String, productUuid: UUID): UUID =
    productService.findOwnedProduct(username, productUuid).id!!

  companion object {
    private val logger = LoggerFactory.getLogger(OptionService::class.java)

    private fun newOption(productId: UUID, dto: OptionInputDto) =
      Option(productId, dto.name, values(dto))

    private fun values(dto: OptionInputDto): Set<String> = dto.values ?: emptySet()
  }
}

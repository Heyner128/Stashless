package me.heyner.stashless.catalog.interfaces

import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import java.util.UUID
import me.heyner.stashless.catalog.application.OptionService
import me.heyner.stashless.catalog.application.dto.OptionInputDto
import me.heyner.stashless.catalog.application.dto.OptionOutputDto
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@SecurityRequirement(name = "JWT token")
@Tag(name = "Options")
@RestController
@RequestMapping("/users/{username}/products/{productUuid}/options")
class OptionController(private val optionService: OptionService) {

  @GetMapping
  fun getProductOptions(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
  ): List<OptionOutputDto> = optionService.getOptions(username, productUuid)

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  fun createOption(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
    @RequestBody @Valid optionDto: OptionInputDto,
  ): OptionOutputDto = optionService.addOption(username, productUuid, optionDto)

  @PutMapping
  fun updateOptions(
    @PathVariable username: String,
    @PathVariable productUuid: UUID,
    @RequestBody @Valid optionDtos: List<OptionInputDto>,
  ): List<OptionOutputDto> = optionService.updateOptions(username, productUuid, optionDtos)
}

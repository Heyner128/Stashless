package me.heyner.stashless.catalog.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;

@Data
@Accessors(chain = true)
@NoArgsConstructor
public class ProductInputDto {
  @SuppressWarnings("NullAway.Init")
  @NotBlank(message = "The name can't be empty")
  private String name;

  @SuppressWarnings("NullAway.Init")
  @NotNull
  private String description;

  @SuppressWarnings("NullAway.Init")
  @NotBlank(message = "The brand can't be empty")
  private String brand;
}

package me.heyner.stashless.inventory.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;
import org.jspecify.annotations.Nullable;

@Data
@Accessors(chain = true)
@NoArgsConstructor
public class InventoryItemInputDto {
  @SuppressWarnings("NullAway.Init")
  @NotNull
  private UUID productUuid;

  @SuppressWarnings("NullAway.Init")
  @NotNull
  private BigDecimal costPrice;

  @SuppressWarnings("NullAway.Init")
  @NotNull
  private Long amountAvailable;

  private int marginPercentage;

  @SuppressWarnings("NullAway.Init")
  @NotBlank(message = "The name can't be empty")
  private String name;

  @Nullable private Map<String, String> options;
  private int quantity;
}

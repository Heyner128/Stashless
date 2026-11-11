package me.heyner.stashless.catalog.application.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.Set;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;
import org.jspecify.annotations.Nullable;

@Data
@NoArgsConstructor
@Accessors(chain = true)
public class OptionInputDto {
  @SuppressWarnings("NullAway.Init")
  @NotBlank(message = "The option name can't be empty")
  private String name;

  @Nullable private Set<String> values;
}

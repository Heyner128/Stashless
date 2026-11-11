package me.heyner.stashless.catalog.application.dto;

import java.util.Date;
import java.util.UUID;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;
import me.heyner.stashless.identity.application.dto.UserDto;
import org.jspecify.annotations.Nullable;

@Data
@Accessors(chain = true)
@NoArgsConstructor
public class ProductOutputDto {
  @Nullable private UUID id;
  @Nullable private String name;
  @Nullable private String description;
  @Nullable private String brand;
  @Nullable private UserDto user;
  @Nullable private Date createdAt;
  @Nullable private Date updatedAt;
}

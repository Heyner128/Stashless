package me.heyner.stashless.identity.application.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.Accessors;
import me.heyner.stashless.identity.application.validation.PasswordMatches;
import me.heyner.stashless.identity.application.validation.ValidEmail;
import me.heyner.stashless.identity.domain.Authority;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.GrantedAuthority;

@Getter
@Accessors(chain = true)
@NoArgsConstructor
@EqualsAndHashCode
@PasswordMatches
public class UserDto {
  @SuppressWarnings("NullAway.Init")
  @Setter
  @NotNull
  private String username;

  @SuppressWarnings("NullAway.Init")
  @NotNull
  @ValidEmail
  @Setter
  private String email;

  @Nullable
  @Size(min = 1)
  private Set<Authority> authorities;

  @Nullable
  @Setter
  @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
  private String password;

  // Spring Security shit don't touch
  public void setAuthorities(Collection<? extends GrantedAuthority> authorities) {
    this.authorities =
        authorities.stream()
            .map(authority -> Authority.valueOf(authority.getAuthority()))
            .collect(Collectors.toSet());
  }

  @JsonSetter
  public UserDto setAuthorities(Set<Authority> authorities) {
    this.authorities = authorities;
    return this;
  }
}

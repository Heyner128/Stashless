package me.heyner.stashless.identity.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.Collection;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.proxy.HibernateProxy;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Aggregate root of the identity context. */
@Entity
@Getter
@ToString
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(
    name = "application_user",
    uniqueConstraints = {
      @UniqueConstraint(columnNames = "email"),
      @UniqueConstraint(columnNames = "username")
    })
public class User implements UserDetails {

  @JsonIgnore
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Nullable
  private Long id;

  @Column(nullable = false)
  @Nullable
  private String email;

  @Column(nullable = false)
  @Nullable
  private String username;

  @Column(nullable = false)
  @JsonIgnore
  @ToString.Exclude
  @Nullable
  private String password;

  @ElementCollection(fetch = FetchType.EAGER)
  @Enumerated(EnumType.STRING)
  @NonNull
  private Set<Authority> authorities = new HashSet<>();

  /** Registers a new user with the default {@link Authority#USER} role. */
  public User(String email, String username, String rawPassword, PasswordEncoder encoder) {
    this.email = email;
    this.username = username;
    this.password = encoder.encode(rawPassword);
    this.authorities.add(Authority.USER);
  }

  public void updateProfile(@Nullable String username, @Nullable String email) {
    if (username != null) {
      this.username = username;
    }
    if (email != null) {
      this.email = email;
    }
  }

  public void replaceAuthorities(Set<Authority> authorities) {
    this.authorities = new HashSet<>(authorities);
  }

  /**
   * Changes the password after verifying the current one.
   *
   * @throws IllegalArgumentException if {@code currentRawPassword} does not match
   */
  public void changePassword(
      @Nullable String currentRawPassword, String newRawPassword, PasswordEncoder encoder) {
    if (currentRawPassword == null || !encoder.matches(currentRawPassword, password)) {
      throw new IllegalArgumentException("Invalid password");
    }
    this.password = encoder.encode(newRawPassword);
  }

  @Override
  public final boolean equals(Object o) {
    if (this == o) {
      return true;
    }
    if (o == null) {
      return false;
    }
    Class<?> objectEffectiveClass = o.getClass();
    if (o instanceof HibernateProxy objectHibernateProxy) {
      objectEffectiveClass =
          objectHibernateProxy.getHibernateLazyInitializer().getPersistentClass();
    }
    Class<?> thisEffectiveClass = this.getClass();
    if (this instanceof HibernateProxy thisHibernateProxy) {
      thisEffectiveClass = thisHibernateProxy.getHibernateLazyInitializer().getPersistentClass();
    }
    if (objectEffectiveClass != thisEffectiveClass) {
      return false;
    }
    User user = (User) o;
    return getId() != null && Objects.equals(getId(), user.getId());
  }

  @Override
  public final int hashCode() {
    int hashCode = this.getClass().hashCode();
    if (this instanceof HibernateProxy hibernateProxy) {
      hashCode = hibernateProxy.getHibernateLazyInitializer().getPersistentClass().hashCode();
    }
    return hashCode;
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return authorities.stream()
        .map(authority -> new SimpleGrantedAuthority(authority.toString()))
        .toList();
  }
}

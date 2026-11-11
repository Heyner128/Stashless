package me.heyner.stashless.catalog.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.Collection;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.proxy.HibernateProxy;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

/** A named axis of variation of a {@link Product} (e.g. "Size") with its allowed values. */
@Entity
@Getter
@ToString
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"product_id", "name"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Option {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Nullable
  private UUID id;

  @Column(nullable = false)
  @Nullable
  private String name;

  @ManyToOne
  @JoinColumn(name = "product_id", nullable = false)
  @Nullable
  private Product product;

  @OneToMany(
      fetch = FetchType.EAGER,
      cascade = CascadeType.ALL,
      mappedBy = "option",
      orphanRemoval = true)
  @NonNull
  private Set<OptionValue> values = new HashSet<>();

  @CreationTimestamp @Nullable private Date createdAt;

  @UpdateTimestamp @Nullable private Date updateAt;

  public Option(Product product, String name, Collection<String> values) {
    this.product = product;
    this.name = name;
    values.forEach(value -> this.values.add(new OptionValue(this, value)));
  }

  public Set<OptionValue> getValues() {
    return Collections.unmodifiableSet(values);
  }

  public Optional<OptionValue> valueNamed(String value) {
    return values.stream().filter(v -> value.equals(v.getOptionValue())).findFirst();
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
    Option option = (Option) o;
    return getId() != null && Objects.equals(getId(), option.getId());
  }

  @Override
  public final int hashCode() {
    int hashCode = this.getClass().hashCode();
    if (this instanceof HibernateProxy hibernateProxy) {
      hashCode = hibernateProxy.getHibernateLazyInitializer().getPersistentClass().hashCode();
    }
    return hashCode;
  }
}

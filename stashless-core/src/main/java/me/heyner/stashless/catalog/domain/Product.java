package me.heyner.stashless.catalog.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.Date;
import java.util.Objects;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import me.heyner.stashless.identity.domain.User;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.proxy.HibernateProxy;
import org.jspecify.annotations.Nullable;

/** Aggregate root of the catalog context. {@link Option}s and {@link SKU}s reference it. */
@Entity
@Getter
@ToString
@Table(uniqueConstraints = {@UniqueConstraint(columnNames = {"user_id", "name"})})
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Product {
  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Column(name = "product_id")
  @Nullable
  private UUID id;

  @Column(nullable = false)
  @Nullable
  private String name;

  @Column(nullable = false)
  @Nullable
  private String description;

  @Column(nullable = false)
  @Nullable
  private String brand;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(nullable = false)
  @Nullable
  private User user;

  @CreationTimestamp @Nullable private Date createdAt;

  @UpdateTimestamp @Nullable private Date updatedAt;

  public Product(User owner, String name, String description, String brand) {
    this.user = owner;
    this.name = name;
    this.description = description;
    this.brand = brand;
  }

  /** Partial update: {@code null} arguments leave the field unchanged. */
  public void update(@Nullable String name, @Nullable String description, @Nullable String brand) {
    if (name != null) {
      this.name = name;
    }
    if (description != null) {
      this.description = description;
    }
    if (brand != null) {
      this.brand = brand;
    }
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
    Product product = (Product) o;
    return getId() != null && Objects.equals(getId(), product.getId());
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

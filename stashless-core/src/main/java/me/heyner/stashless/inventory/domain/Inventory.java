package me.heyner.stashless.inventory.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapKeyJoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;
import me.heyner.stashless.catalog.domain.SKU;
import me.heyner.stashless.identity.domain.User;
import me.heyner.stashless.shared.domain.EntityNotFoundException;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.proxy.HibernateProxy;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

/** Aggregate root of the inventory context: a user's stock of {@link SKU}s and quantities. */
@Entity
@Getter
@ToString
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(uniqueConstraints = {@UniqueConstraint(columnNames = {"user_id", "name"})})
public class Inventory {
  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Nullable
  private UUID id;

  @Column(nullable = false)
  @Nullable
  private String name;

  @Nullable private String description;

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(
      name = "inventory_items",
      joinColumns =
          @JoinColumn(name = "inventory_id", referencedColumnName = "id", nullable = false))
  @Column(name = "quantity", nullable = false)
  @MapKeyJoinColumn(name = "sku_id", referencedColumnName = "id")
  @NonNull
  private Map<SKU, Integer> items = new HashMap<>();

  @ManyToOne
  @JoinColumn(nullable = false)
  @Nullable
  private User user;

  @CreationTimestamp @Nullable private Date createdAt;

  @UpdateTimestamp @Nullable private Date updatedAt;

  public Inventory(User owner, String name, @Nullable String description) {
    this.user = owner;
    this.name = name;
    this.description = description;
  }

  /** Partial update: {@code null} arguments leave the field unchanged. */
  public void update(@Nullable String name, @Nullable String description) {
    if (name != null) {
      this.name = name;
    }
    if (description != null) {
      this.description = description;
    }
  }

  public Map<SKU, Integer> getItems() {
    return Collections.unmodifiableMap(items);
  }

  /** Adds the SKU or sets its quantity if already stocked. */
  public void stock(SKU sku, int quantity) {
    items.put(sku, quantity);
  }

  public int quantityOf(SKU sku) {
    Integer quantity = items.get(sku);
    if (quantity == null) {
      throw new EntityNotFoundException("Item not found in inventory");
    }
    return quantity;
  }

  /**
   * Removes the SKU from this inventory.
   *
   * @throws EntityNotFoundException if the SKU is not stocked here
   */
  public void unstock(SKU sku) {
    if (items.remove(sku) == null) {
      throw new EntityNotFoundException("Item not found in inventory");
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
    if (thisEffectiveClass != objectEffectiveClass) {
      return false;
    }
    Inventory inventory = (Inventory) o;
    return getId() != null && Objects.equals(getId(), inventory.getId());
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

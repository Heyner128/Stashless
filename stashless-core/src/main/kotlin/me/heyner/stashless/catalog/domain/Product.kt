package me.heyner.stashless.catalog.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.util.Date
import java.util.UUID
import me.heyner.stashless.shared.domain.effectiveClass
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp

/**
 * Aggregate root of the catalog context. [Option]s and [SKU]s reference it by id; it references its
 * owner by `userId`.
 */
@Entity
@Table(uniqueConstraints = [UniqueConstraint(columnNames = ["user_id", "name"])])
class Product(ownerId: Long, name: String, description: String, brand: String) {
  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Column(name = "product_id")
  var id: UUID? = null
    protected set

  @Column(nullable = false)
  var name: String = name
    protected set

  @Column(nullable = false)
  var description: String = description
    protected set

  @Column(nullable = false)
  var brand: String = brand
    protected set

  @Column(name = "user_id", nullable = false)
  var userId: Long = ownerId
    protected set

  @CreationTimestamp
  var createdAt: Date? = null
    protected set

  @UpdateTimestamp
  var updatedAt: Date? = null
    protected set

  /** Partial update: `null` arguments leave the field unchanged. */
  fun update(name: String?, description: String?, brand: String?) {
    name?.let { this.name = it }
    description?.let { this.description = it }
    brand?.let { this.brand = it }
  }

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is Product &&
        effectiveClass() == other.effectiveClass() &&
        id != null &&
        id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "Product(id=$id, name=$name, description=$description, brand=$brand, userId=$userId, " +
      "createdAt=$createdAt, updatedAt=$updatedAt)"
}

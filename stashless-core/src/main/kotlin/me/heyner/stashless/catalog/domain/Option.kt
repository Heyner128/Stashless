package me.heyner.stashless.catalog.domain

import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.util.Collections
import java.util.Date
import java.util.UUID
import me.heyner.stashless.shared.domain.effectiveClass
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.Fetch
import org.hibernate.annotations.FetchMode
import org.hibernate.annotations.UpdateTimestamp

/**
 * Aggregate root: a named axis of variation of a [Product] (e.g. "Size") with its allowed values.
 * Values are identified by their text.
 */
@Entity
@Table(uniqueConstraints = [UniqueConstraint(columnNames = ["product_id", "name"])])
class Option(productId: UUID, name: String, values: Collection<String>) {

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  var id: UUID? = null
    protected set

  @Column(nullable = false)
  var name: String = name
    protected set

  @Column(name = "product_id", nullable = false)
  var productId: UUID = productId
    protected set

  @ElementCollection(fetch = FetchType.EAGER)
  @Fetch(FetchMode.SUBSELECT)
  @CollectionTable(name = "option_value", joinColumns = [JoinColumn(name = "option_id")])
  @Column(name = "option_value", nullable = false)
  private var _values: MutableSet<String> = values.toHashSet()

  @CreationTimestamp
  var createdAt: Date? = null
    protected set

  @UpdateTimestamp
  var updateAt: Date? = null
    protected set

  val values: Set<String>
    get() = Collections.unmodifiableSet(_values)

  fun hasValue(value: String): Boolean = value in _values

  /** Replaces the allowed values, mutating in place so only the difference hits the database. */
  fun replaceValues(newValues: Collection<String>) {
    _values.retainAll(newValues)
    _values.addAll(newValues)
  }

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is Option &&
        effectiveClass() == other.effectiveClass() &&
        id != null &&
        id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "Option(id=$id, name=$name, productId=$productId, values=$_values, createdAt=$createdAt, " +
      "updateAt=$updateAt)"
}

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
import jakarta.persistence.MapKeyColumn
import jakarta.persistence.Table
import java.math.BigDecimal
import java.util.Collections
import java.util.Date
import java.util.UUID
import me.heyner.stashless.shared.domain.EntityNotFoundException
import me.heyner.stashless.shared.domain.effectiveClass
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.Fetch
import org.hibernate.annotations.FetchMode
import org.hibernate.annotations.UpdateTimestamp

/**
 * Aggregate root: a sellable variant of a [Product], i.e. the product plus one chosen value per
 * [Option]. Stored as option id → value text. At or under its [reorderPoint] its stock is low.
 */
@Entity
@Table(name = "sku")
class SKU(
  productId: UUID,
  name: String,
  costPrice: BigDecimal,
  marginPercentage: Int,
  reorderPoint: Int? = null,
) {
  init {
    requireValidReorderPoint(reorderPoint)
  }

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  var id: UUID? = null
    protected set

  @Column(nullable = false)
  var name: String = name
    protected set

  @Column(nullable = false)
  var costPrice: BigDecimal = costPrice
    protected set

  @Column(nullable = false)
  var marginPercentage: Int = marginPercentage
    protected set

  /** At or under this quantity the stock is low; `null`: never low. */
  var reorderPoint: Int? = reorderPoint
    protected set

  @Column(name = "product_id", nullable = false)
  var productId: UUID = productId
    protected set

  @ElementCollection(fetch = FetchType.EAGER)
  @Fetch(FetchMode.SUBSELECT)
  @CollectionTable(name = "sku_options", joinColumns = [JoinColumn(name = "sku_id")])
  @MapKeyColumn(name = "option_id")
  @Column(name = "option_value", nullable = false)
  private var _options: MutableMap<UUID, String> = HashMap()

  @CreationTimestamp
  var createdAt: Date? = null
    protected set

  @UpdateTimestamp
  var updateAt: Date? = null
    protected set

  /** Option id → chosen value. */
  val options: Map<UUID, String>
    get() = Collections.unmodifiableMap(_options)

  /**
   * Partial update: `null` [name] and [costPrice] leave them unchanged; [marginPercentage] and
   * [reorderPoint] are always set (`null` clears the reorder point).
   */
  fun update(name: String?, costPrice: BigDecimal?, marginPercentage: Int, reorderPoint: Int?) {
    requireValidReorderPoint(reorderPoint)
    name?.let { this.name = it }
    costPrice?.let { this.costPrice = it }
    this.marginPercentage = marginPercentage
    this.reorderPoint = reorderPoint
  }

  /**
   * Chooses [value] for [option], replacing any previous choice.
   *
   * @throws IllegalArgumentException if the option belongs to another product
   * @throws EntityNotFoundException if the option has no such value
   */
  fun select(option: Option, value: String) {
    require(option.productId == productId) {
      "Option ${option.name} does not belong to this SKU's product"
    }
    if (!option.hasValue(value)) {
      throw EntityNotFoundException("error.option.valueNotFound", option.name, value)
    }
    _options[option.id!!] = value
  }

  fun clearSelections() {
    _options.clear()
  }

  /** Drops choices whose option or value no longer exists among [currentOptions]. */
  fun retainValidSelections(currentOptions: Collection<Option>) {
    _options.entries.removeIf { (optionId, value) ->
      currentOptions.none { it.id == optionId && it.hasValue(value) }
    }
  }

  private fun requireValidReorderPoint(reorderPoint: Int?) =
    require(reorderPoint == null || reorderPoint >= 0) { "A reorder point can't be negative" }

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is SKU && effectiveClass() == other.effectiveClass() && id != null && id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "SKU(id=$id, name=$name, costPrice=$costPrice, marginPercentage=$marginPercentage, " +
      "reorderPoint=$reorderPoint, " +
      "productId=$productId, options=$_options, createdAt=$createdAt, updateAt=$updateAt)"
}

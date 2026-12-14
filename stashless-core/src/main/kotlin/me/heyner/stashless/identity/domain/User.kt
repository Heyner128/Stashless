package me.heyner.stashless.identity.domain

import com.fasterxml.jackson.annotation.JsonIgnore
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import me.heyner.stashless.shared.domain.effectiveClass
import org.springframework.security.core.GrantedAuthority
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.security.crypto.password.PasswordEncoder

/**
 * Aggregate root of the identity context. Registers a new user with the default [Authority.USER]
 * role.
 */
@Entity
@Table(
  name = "application_user",
  uniqueConstraints =
    [UniqueConstraint(columnNames = ["email"]), UniqueConstraint(columnNames = ["username"])],
)
class User(email: String, username: String, rawPassword: String, encoder: PasswordEncoder) :
  UserDetails {

  @field:JsonIgnore
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  var id: Long? = null
    protected set

  @Column(nullable = false)
  var email: String = email
    protected set

  @Column(nullable = false) private var username: String = username

  @field:JsonIgnore
  @Column(nullable = false)
  private var password: String = encoder.encode(rawPassword)!!

  @ElementCollection(fetch = FetchType.EAGER)
  @Enumerated(EnumType.STRING)
  private var authorities: MutableSet<Authority> = hashSetOf(Authority.USER)

  fun updateProfile(username: String?, email: String?) {
    username?.let { this.username = it }
    email?.let { this.email = it }
  }

  fun replaceAuthorities(authorities: Set<Authority>) {
    this.authorities = HashSet(authorities)
  }

  /**
   * Changes the password after verifying the current one.
   *
   * @throws IllegalArgumentException if [currentRawPassword] does not match
   */
  fun changePassword(
    currentRawPassword: String?,
    newRawPassword: String,
    encoder: PasswordEncoder,
  ) {
    require(currentRawPassword != null && encoder.matches(currentRawPassword, password)) {
      "Invalid password"
    }
    password = encoder.encode(newRawPassword)!!
  }

  override fun getUsername(): String = username

  override fun getPassword(): String = password

  override fun getAuthorities(): Collection<GrantedAuthority> = authorities.map {
    SimpleGrantedAuthority(it.toString())
  }

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is User && effectiveClass() == other.effectiveClass() && id != null && id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "User(id=$id, email=$email, username=$username, authorities=$authorities)"
}

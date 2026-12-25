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
import java.security.SecureRandom
import java.time.Duration
import java.time.Instant
import java.util.Base64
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

  /** When this demo account and its data are deleted; `null` for real accounts. */
  var demoExpiresAt: Instant? = null
    protected set

  /** SHA-256 of the token in the demo visitor's cookie, which signs them back in. */
  @field:JsonIgnore
  var demoTokenHash: String? = null
    protected set

  /** Whether the user gets the daily low-stock email (never sent to demo accounts). */
  @Column(nullable = false)
  var lowStockEmail: Boolean = true
    protected set

  /** The language the user last used ("en", "es", "fr"), for emails; `null` until known. */
  var language: String? = null
    protected set

  val isDemo: Boolean
    get() = demoExpiresAt != null

  /**
   * `null` arguments leave the field unchanged.
   *
   * @throws DemoAccountException for a demo account, which can't be changed
   */
  fun updateProfile(username: String?, email: String?, lowStockEmail: Boolean? = null) {
    if (isDemo) throw DemoAccountException()
    username?.let { this.username = it }
    email?.let { this.email = it }
    lowStockEmail?.let { this.lowStockEmail = it }
  }

  /** Remembers the language the user is using now. */
  fun useLanguage(language: String) {
    this.language = language
  }

  /**
   * Changes the password after verifying the current one.
   *
   * @throws WrongPasswordException if [currentRawPassword] does not match
   */
  fun changePassword(
    currentRawPassword: String?,
    newRawPassword: String,
    encoder: PasswordEncoder,
  ) {
    if (isDemo) throw DemoAccountException()
    if (currentRawPassword == null || !encoder.matches(currentRawPassword, password)) {
      throw WrongPasswordException()
    }
    password = encoder.encode(newRawPassword)!!
  }

  override fun getUsername(): String = username

  override fun getPassword(): String = password

  override fun getAuthorities(): Collection<GrantedAuthority> = authorities.map {
    SimpleGrantedAuthority(it.toString())
  }

  companion object {
    /** How long a demo account lives. */
    val DEMO_LIFETIME: Duration = Duration.ofDays(7)

    private val random = SecureRandom()

    /** A random string of letters and digits, e.g. for names and throwaway passwords. */
    fun randomString(bytes: Int): String =
      Base64.getUrlEncoder()
        .withoutPadding()
        .encodeToString(ByteArray(bytes).also(random::nextBytes))

    /** A demo account: a random name, a password nobody knows, deleted after [DEMO_LIFETIME]. */
    fun demo(tokenHash: String, now: Instant, encoder: PasswordEncoder): User {
      val username = "demo-" + randomString(6).lowercase().replace(Regex("[^a-z0-9]"), "x")
      return User("$username@demo.invalid", username, randomString(24), encoder).apply {
        demoTokenHash = tokenHash
        demoExpiresAt = now.plus(DEMO_LIFETIME)
      }
    }
  }

  final override fun equals(other: Any?): Boolean =
    this === other ||
      (other is User && effectiveClass() == other.effectiveClass() && id != null && id == other.id)

  final override fun hashCode(): Int = effectiveClass().hashCode()

  override fun toString(): String =
    "User(id=$id, email=$email, username=$username, authorities=$authorities)"
}

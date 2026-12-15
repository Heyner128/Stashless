package me.heyner.stashless.oidc

import java.security.KeyPairGenerator
import java.util.Base64
import me.heyner.stashless.identity.infrastructure.SigningKeyConfiguration
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Test

class SigningKeyConfigurationTests {

  @Test
  fun configuredKeyIsTheSameAcrossStarts() {
    val keyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    val encoded = Base64.getMimeEncoder().encodeToString(keyPair.private.encoded)

    val first = SigningKeyConfiguration.rsaKey(encoded)
    val second = SigningKeyConfiguration.rsaKey(encoded)

    assertEquals(first.keyID, second.keyID)
    assertEquals(keyPair.public, first.toRSAPublicKey())
    assertEquals(first.toRSAPrivateKey(), second.toRSAPrivateKey())
  }

  @Test
  fun withoutAConfiguredKeyEachStartGetsANewOne() {
    assertNotEquals(
      SigningKeyConfiguration.rsaKey("").keyID,
      SigningKeyConfiguration.rsaKey("").keyID,
    )
  }
}

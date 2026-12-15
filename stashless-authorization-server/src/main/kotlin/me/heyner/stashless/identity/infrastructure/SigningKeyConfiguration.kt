package me.heyner.stashless.identity.infrastructure

import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.RSAKey
import com.nimbusds.jose.jwk.source.ImmutableJWKSet
import com.nimbusds.jose.jwk.source.JWKSource
import com.nimbusds.jose.proc.SecurityContext
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateCrtKey
import java.security.interfaces.RSAPublicKey
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.RSAPublicKeySpec
import java.util.Base64
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.config.annotation.web.configuration.OAuth2AuthorizationServerConfiguration
import org.springframework.security.oauth2.jwt.JwtDecoder

/**
 * The key that signs the tokens. Without one Spring generates a new key at every start, which
 * invalidates every issued token on each deploy; production sets `JWT_SIGNING_KEY` (a base64 PKCS#8
 * RSA private key: `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -outform DER |
 * base64`). Dev and tests, without it, still get a throwaway key.
 */
@Configuration
class SigningKeyConfiguration {

  @Bean
  fun jwkSource(@Value("\${JWT_SIGNING_KEY:}") signingKey: String): JWKSource<SecurityContext> =
    ImmutableJWKSet(JWKSet(rsaKey(signingKey)))

  /** Checks the tokens sent back to this server's own /users endpoints. */
  @Bean
  fun jwtDecoder(jwkSource: JWKSource<SecurityContext>): JwtDecoder =
    OAuth2AuthorizationServerConfiguration.jwtDecoder(jwkSource)

  companion object {
    private val log = LoggerFactory.getLogger(SigningKeyConfiguration::class.java)

    fun rsaKey(encodedPrivateKey: String): RSAKey {
      val factory = KeyFactory.getInstance("RSA")
      val privateKey =
        if (encodedPrivateKey.isBlank()) {
          log.warn(
            "JWT_SIGNING_KEY is not set: tokens are signed with a key that changes on restart"
          )
          KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair().private
        } else {
          factory.generatePrivate(
            PKCS8EncodedKeySpec(Base64.getMimeDecoder().decode(encodedPrivateKey))
          )
        }
          as RSAPrivateCrtKey
      val publicKey =
        factory.generatePublic(RSAPublicKeySpec(privateKey.modulus, privateKey.publicExponent))
          as RSAPublicKey
      // The id is derived from the key, so it stays the same across restarts too.
      return RSAKey.Builder(publicKey).privateKey(privateKey).keyIDFromThumbprint().build()
    }
  }
}

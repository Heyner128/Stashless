package me.heyner.stashless.inventory.application

import java.util.Locale
import me.heyner.stashless.catalog.application.SKUService
import me.heyner.stashless.catalog.domain.SKURepository
import me.heyner.stashless.identity.domain.User
import me.heyner.stashless.identity.domain.UserRepository
import me.heyner.stashless.inventory.domain.InventoryRepository
import me.heyner.stashless.inventory.domain.StockStatus
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.MessageSource
import org.springframework.mail.SimpleMailMessage
import org.springframework.mail.javamail.JavaMailSender
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/**
 * The daily low-stock email: each real account that wants it, and has items low or out of stock,
 * gets one plain-text email in its language. Off while `SMTP_HOST` is empty.
 */
@Service
class LowStockEmailService(
  private val userRepository: UserRepository,
  private val inventoryRepository: InventoryRepository,
  private val skuRepository: SKURepository,
  private val skuService: SKUService,
  private val mailSender: JavaMailSender,
  private val messages: MessageSource,
  @Value("\${spring.mail.host:}") private val host: String,
  @Value("\${spring.mail.username:}") private val smtpUsername: String,
  @Value("\${stashless.low-stock-email.from:}") private val sender: String,
  @Value("\${stashless.frontend-url}") private val frontendUrl: String,
) {

  @Scheduled(cron = "\${stashless.low-stock-email.cron}")
  fun daily() {
    if (host.isBlank()) return
    logger.info("Low-stock emails sent: {}", sendAll())
  }

  /** Sends the emails now; returns how many went out. One failing address doesn't stop the rest. */
  // ponytail: one pass over every user; batch by page past a few thousand accounts.
  @Transactional(readOnly = true)
  fun sendAll(): Int =
    userRepository.findByLowStockEmailTrueAndDemoExpiresAtIsNull().count { user ->
      runCatching { send(user) }
        .onFailure { logger.warn("Low-stock email to user {} failed", user.id, it) }
        .getOrDefault(false)
    }

  private fun send(user: User): Boolean {
    val due =
      inventoryRepository
        .findByUserId(user.id!!)
        .associateWith { inventory -> inventory.items.filterValues { it.status != StockStatus.OK } }
        .filterValues { it.isNotEmpty() }
    if (due.isEmpty()) return false
    val skus =
      skuRepository.findAllById(due.values.flatMap { it.keys }.toSet()).associateBy { it.id!! }
    val optionNames = skuService.optionNames(skus.values)
    val locale = Locale.of(user.language ?: "en")
    fun message(key: String, vararg args: Any) = messages.getMessage(key, arrayOf(*args), locale)

    val body = buildString {
      appendLine(message("email.lowStock.intro"))
      due.entries
        .sortedBy { it.key.name }
        .forEach { (inventory, items) ->
          appendLine()
          appendLine(inventory.name)
          items.entries
            .mapNotNull { (skuId, item) -> skus[skuId]?.let { it to item } }
            .sortedWith(compareBy({ it.second.status }, { it.first.name }))
            .forEach { (sku, item) ->
              val variant = SKUService.selectionsByName(sku, optionNames).values.joinToString(" / ")
              val label = if (variant.isBlank()) sku.name else "${sku.name} ($variant)"
              val line =
                if (item.status == StockStatus.OUT) message("email.lowStock.out", label)
                else message("email.lowStock.low", label, item.quantity, item.reorderPoint ?: 0)
              appendLine("- $line")
            }
        }
      appendLine()
      appendLine(message("email.lowStock.link", "$frontendUrl/${locale.language}/"))
      appendLine(message("email.lowStock.footer"))
    }
    mailSender.send(
      SimpleMailMessage().apply {
        setFrom(sender.ifBlank { smtpUsername })
        setTo(user.email)
        subject = message("email.lowStock.subject", due.values.sumOf { it.size })
        text = body
      }
    )
    return true
  }

  companion object {
    private val logger = LoggerFactory.getLogger(LowStockEmailService::class.java)
  }
}

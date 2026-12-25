package me.heyner.stashless

import io.swagger.v3.oas.annotations.OpenAPIDefinition
import io.swagger.v3.oas.annotations.info.Contact
import io.swagger.v3.oas.annotations.info.Info
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import org.springframework.scheduling.annotation.EnableScheduling

@OpenAPIDefinition(
  info =
    Info(
      title = "Inventory Pro",
      version = "0.1",
      description = "Inventory Pro API documentation",
      contact =
        Contact(url = "https://heyner.me", name = "Heyner Cuevas", email = "admin@heyner.me"),
    )
)
@SpringBootApplication
@EnableScheduling
class StashlessApplication

fun main(args: Array<String>) {
  runApplication<StashlessApplication>(*args)
}

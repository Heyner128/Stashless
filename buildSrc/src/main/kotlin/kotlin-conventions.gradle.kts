import org.gradle.accessors.dm.LibrariesForLibs
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

val libs = the<LibrariesForLibs>()

plugins {
    id("org.jetbrains.kotlin.jvm")
    // open classes for Spring proxies (@Component, @Transactional, ...)
    id("org.jetbrains.kotlin.plugin.spring")
    // no-arg constructors for @Entity
    id("org.jetbrains.kotlin.plugin.jpa")
    id("jacoco-conventions")
    id("spotless-conventions")
}

group = "me.heyner"
version = "0.0.1"

// Keep Spring Boot's dependency management from downgrading the Kotlin stdlib/reflect.
extra["kotlin.version"] = libs.versions.kotlin.get()

java {
    sourceCompatibility = JavaVersion.VERSION_25
    targetCompatibility = JavaVersion.VERSION_25
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_25
        javaParameters = true
        freeCompilerArgs.add("-Xjsr305=strict")
    }
}

// Hibernate proxies need open entity classes.
allOpen {
    annotation("jakarta.persistence.Entity")
    annotation("jakarta.persistence.MappedSuperclass")
    annotation("jakarta.persistence.Embeddable")
}

repositories {
    mavenCentral()
}

dependencies {
    implementation(libs.kotlin.reflect)
}

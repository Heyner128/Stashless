plugins {
    id("com.diffplug.spotless")
}

repositories {
    mavenCentral()
}

// Resolve formatter deps here, outside Spring's BOM, which would otherwise force ktfmt's
// Kotlin compiler to the project's Kotlin version and break it.
spotless {
    predeclareDeps()
}

configure<com.diffplug.gradle.spotless.SpotlessExtensionPredeclare> {
    kotlin {
        ktfmt("0.64")
    }
}

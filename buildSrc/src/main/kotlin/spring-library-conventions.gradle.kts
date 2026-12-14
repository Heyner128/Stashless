import org.gradle.accessors.dm.LibrariesForLibs

val libs = the<LibrariesForLibs>()

plugins {
    java
    id("org.springframework.boot").apply(false)
    id("io.spring.dependency-management")
    id("org.jetbrains.kotlin.kapt")
}
tasks.bootJar.configure {
    enabled = false
}

dependencyManagement {
    imports {
        mavenBom(org.springframework.boot.gradle.plugin.SpringBootPlugin.BOM_COORDINATES)
    }
}

dependencies {
    "kapt"(libs.spring.boot.configuration.processor)
}

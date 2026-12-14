

plugins {
    `kotlin-dsl`
}

repositories {
    mavenCentral()
    gradlePluginPortal()
}

dependencies {
    implementation(libs.spring.boot.gradle)
    implementation(libs.spring.dependency.management.gradle)
    implementation(libs.spotless.gradle)
    implementation(libs.kotlin.gradle)
    implementation(libs.kotlin.allopen.gradle)
    implementation(libs.kotlin.noarg.gradle)
    implementation(libs.node.gradle)
    implementation(files((libs as Any).javaClass.superclass.protectionDomain.codeSource.location))
}
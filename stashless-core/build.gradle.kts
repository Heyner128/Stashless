plugins {
    id("kotlin-conventions")
    id("liquibase-conventions")
    id("spring-library-conventions")
}


dependencies {
    implementation(libs.spring.boot.starter.webmvc)
    implementation(libs.spring.boot.starter.actuator)
    implementation(libs.spring.boot.starter.security)
    implementation(libs.spring.boot.starter.data.jpa)
    implementation(libs.spring.boot.starter.liquibase)
    implementation(libs.spring.boot.starter.validation)
    implementation(libs.spring.boot.starter.webmvc)
    implementation(libs.spring.boot.devtools)

    implementation(libs.mapstruct)
    "kapt"(libs.mapstruct.processor)

    implementation(libs.springdoc)

    testImplementation(libs.spring.boot.starter.test)
    testImplementation(libs.spring.boot.starter.security.test)
}
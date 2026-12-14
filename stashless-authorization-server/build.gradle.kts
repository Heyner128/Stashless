plugins {
    id("kotlin-conventions")
    id("spring-conventions")
    id("frontend-conventions")
}

springBoot {
    mainClass = "me.heyner.stashless.AuthorizationServerApplicationKt"
}

projectProperties.prefix = "as"

dependencies {
    implementation(project(":stashless-core"))
    implementation(libs.mapstruct)
    implementation(libs.spring.boot.starter.webmvc)
    implementation(libs.spring.boot.starter.data.jpa)
    implementation(libs.spring.boot.starter.validation)
    implementation(libs.spring.boot.starter.jdbc)
    implementation(libs.spring.boot.starter.security)
    implementation(libs.spring.boot.starter.actuator)
    implementation(libs.spring.boot.starter.oauth2.authorization.server)
    implementation(libs.springdoc)

    testImplementation(libs.spring.boot.starter.test)
    testImplementation(libs.spring.boot.starter.webmvc.test)
    testImplementation(libs.spring.boot.resttestclient)
    testImplementation(libs.spring.boot.starter.security.test)
}
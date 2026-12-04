plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "fr.ayoub.tinytouch"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.ayoub.tinytouch"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    // Meme cle a chaque compilation : les mises a jour s'installent par-dessus.
    signingConfigs {
        create("tt") {
            storeFile = file("tinytouch.jks")
            storePassword = "tinytouch"
            keyAlias = "tinytouch"
            keyPassword = "tinytouch"
        }
    }

    buildTypes {
        debug { signingConfig = signingConfigs.getByName("tt") }
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("tt")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    // Aucune bibliotheque : uniquement les API Android de base.
}

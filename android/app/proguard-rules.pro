# React Native
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# Audio processing
-keep class com.hearclearazure.** { *; }
-keep class com.tempproject.** { *; }

# Keep native methods
-keepclassmembers class * {
    @com.facebook.react.bridge.ReactMethod <methods>;
}

# Keep our services
-keep class * extends android.app.Service

# Don't obfuscate method parameters
-keepparameternames

# Keep LineNumberTable for stack traces
-keepattributes SourceFile,LineNumberTable

# Keep annotations
-keepattributes *Annotation*

# Keep generic signatures
-keepattributes Signature

# Keep R classes
-keep class **.R { *; }
-keep class **.R$* { *; }
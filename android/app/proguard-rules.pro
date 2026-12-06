# ==============================================================================
# R8 / ProGuard Keep Rules for Popeye 2 (com.jawk.popeye2)
# Capacitor Core, Plugins, WebView JS Bridges & Google Mobile Ads (AdMob)
# ==============================================================================

# Keep Capacitor bridge, annotations, plugins & JS-invoked methods
-keep class com.getcapacitor.** { *; }
-keep interface com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.jawk.popeye2.MainActivity { *; }

# Keep Capacitor community AdMob & official plugins
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.capacitorjs.plugins.** { *; }

# Keep Google Mobile Ads (AdMob) SDK & Mediation classes
-keep class com.google.android.gms.ads.** { *; }
-keep public class com.google.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Prevent stripping dynamically accessed Android WebView interfaces
-keepclassmembers class * extends android.webkit.WebViewClient {
    public void *(android.webkit.WebView, java.lang.String, android.graphics.Bitmap);
    public boolean *(android.webkit.WebView, java.lang.String);
}
-keepclassmembers class * extends android.webkit.WebChromeClient {
    public void *(android.view.View, android.webkit.WebChromeClient$CustomViewCallback);
}

# Silence benign optional platform warnings
-dontwarn com.google.android.gms.**
-dontwarn org.apache.cordova.**

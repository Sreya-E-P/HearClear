// App.js
import React, { useEffect } from "react";
import { 
  StatusBar, 
  Image, 
  View, 
  StyleSheet, 
  LogBox,
  DeviceEventEmitter 
} from "react-native"; 
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

// Context & Navigation
import { AppProvider } from "./src/context/AppContext";
import { AzureProvider } from "./src/context/AzureContext";
import AppNavigator from "./src/navigation/AppNavigator";

// Native Modules
import SplashScreen from "react-native-splash-screen";

// Audio patches
import { applyAudioPatches, optimizeForHearingAid } from "./patches/audio-fix";

// Ignore specific warnings if they clutter the logs
LogBox.ignoreLogs([
  'ViewPropTypes will be removed',
  'new NativeEventEmitter',
  'Require cycle',
]);

// Test native module function
const testNativeModule = async () => {
  try {
    console.log("🔍 Testing native module availability...");
    const { NativeModules } = require('react-native');
    const { HearClearNative } = NativeModules;
    
    if (HearClearNative) {
      console.log("✅ HearClearNative module is available");
      const methods = Object.keys(HearClearNative);
      console.log("📋 Available methods:", methods);
      return true;
    } else {
      console.log("⚠️ HearClearNative module not found");
      return false;
    }
  } catch (error) {
    console.log("❌ Error testing native module:", error.message);
    return false;
  }
};

const App = () => {
  useEffect(() => {
    // Initialize app components
    const initializeApp = async () => {
      try {
        console.log("🚀 Initializing HearClear app...");
        
        // Hide splash screen
        try {
          if (SplashScreen && typeof SplashScreen.hide === 'function') {
            SplashScreen.hide();
            console.log("✅ Splash screen hidden");
          }
        } catch (e) {
          console.warn("⚠️ SplashScreen hide failed:", e.message);
        }
        
        // Test native module
        await testNativeModule();
        
        // Apply audio patches on app start
        console.log("🎧 Applying audio patches...");
        const patchResult = await applyAudioPatches();
        if (patchResult) {
          console.log("✅ Audio patches applied successfully");
        } else {
          console.log("⚠️ Audio patches may not be fully applied");
        }
        
        // Apply hearing aid optimization
        console.log("🔊 Optimizing for hearing aid mode...");
        const optimizationResult = await optimizeForHearingAid();
        if (optimizationResult) {
          console.log("✅ Hearing aid optimization applied");
        }
        
        console.log("🎯 App initialization completed");
      } catch (error) {
        console.error("❌ App initialization error:", error);
      }
    };
    
    initializeApp();
    
    // Listen for debug events from native modules
    let debugSubscription;
    try {
      debugSubscription = DeviceEventEmitter.addListener('debug', (data) => {
        console.log('🔍 Debug Event:', data);
      });
      console.log("✅ Debug event listener registered");
    } catch (error) {
      console.log("⚠️ Could not register debug listener:", error.message);
    }
    
    // Listen for audio events
    let audioSubscription;
    try {
      audioSubscription = DeviceEventEmitter.addListener('audio_event', (data) => {
        console.log('🎵 Audio Event:', data);
      });
    } catch (error) {
      console.log("⚠️ Could not register audio event listener");
    }
    
    // Listen for Bluetooth events
    let bluetoothSubscription;
    try {
      bluetoothSubscription = DeviceEventEmitter.addListener('bluetooth_event', (data) => {
        console.log('🔵 Bluetooth Event:', data);
      });
    } catch (error) {
      console.log("⚠️ Could not register Bluetooth event listener");
    }
    
    // Listen for service events
    let serviceSubscription;
    try {
      serviceSubscription = DeviceEventEmitter.addListener('service_event', (data) => {
        console.log('⚙️ Service Event:', data);
      });
    } catch (error) {
      console.log("⚠️ Could not register service event listener");
    }
    
    // Clean up all subscriptions
    return () => {
      try {
        if (debugSubscription) {
          debugSubscription.remove();
          console.log("✅ Debug listener removed");
        }
        if (audioSubscription) {
          audioSubscription.remove();
        }
        if (bluetoothSubscription) {
          bluetoothSubscription.remove();
        }
        if (serviceSubscription) {
          serviceSubscription.remove();
        }
      } catch (error) {
        console.log("⚠️ Error removing listeners:", error.message);
      }
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <AzureProvider>
            <NavigationContainer>
              <StatusBar
                backgroundColor="#2E7D32"
                barStyle="light-content"
                translucent={false}
              />
              
              {/* Top Branding Bar */}
              <View style={styles.logoHeader}>
                <Image
                  source={require("./assets/logo-small.png")}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>

              {/* Main App Navigation */}
              <AppNavigator />
              
            </NavigationContainer>
          </AzureProvider>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  logoHeader: {
    backgroundColor: "#2E7D32",
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: "center",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
});

export default App;
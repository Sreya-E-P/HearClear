import { NativeModules, Platform } from "react-native";

// FIXED: Using the CORRECT module name from Java
export const HearClearNative = NativeModules.HearClearNative || {};
export const PermissionModule = NativeModules.PermissionModule || {};

// Mock functions for iOS/development
const mockNativeModule = {
  startHearingAssistance: async (amplification, noiseReduction) => {
    console.log(`[Mock] startHearingAssistance: ${amplification}x, NR=${noiseReduction}`);
    return true;
  },
  stopHearingAssistance: async () => {
    console.log("[Mock] stopHearingAssistance");
    return true;
  },
  isServiceRunning: async () => {
    console.log("[Mock] isServiceRunning");
    return false;
  },
  getAudioStats: async () => {
    console.log("[Mock] getAudioStats");
    return {
      amplification: 1.0,
      bufferSize: 4096,
      sampleRate: 44100,
      noiseSuppression: true,
      processingDelay: 25
    };
  },
  isBluetoothSCOEnabled: async () => {
    console.log("[Mock] isBluetoothSCOEnabled");
    return {
      isSCOOn: false,
      isSCOAvailable: false,
      audioMode: "NORMAL"
    };
  },
  enableBluetoothSCO: async (enable) => {
    console.log(`[Mock] enableBluetoothSCO: ${enable}`);
    return true;
  },
  getBluetoothHeadsetInfo: async () => {
    console.log("[Mock] getBluetoothHeadsetInfo");
    return {
      hasBluetooth: true,
      isEnabled: true,
      name: "Mock Bluetooth",
      address: "00:00:00:00:00:00",
      isHeadsetConnected: false
    };
  }
};

const mockPermissionModule = {
  checkPermissions: async () => {
    console.log("[Mock] checkPermissions");
    return {
      "android.permission.RECORD_AUDIO": true,
      "android.permission.MODIFY_AUDIO_SETTINGS": true,
      "android.permission.BLUETOOTH_SCAN": true,
      "android.permission.BLUETOOTH_CONNECT": true,
      "android.permission.ACCESS_FINE_LOCATION": true
    };
  },
  requestPermissions: async () => {
    console.log("[Mock] requestPermissions");
    return true;
  },
};

// Use native module if available, otherwise use mock
export const NativeService =
  Platform.OS === "android" && NativeModules.HearClearNative
    ? NativeModules.HearClearNative
    : mockNativeModule;

export const NativePermissions =
  Platform.OS === "android" && NativeModules.PermissionModule
    ? NativeModules.PermissionModule
    : mockPermissionModule;

// Debug info
console.log("=== NATIVE BRIDGE DEBUG ===");
console.log("Platform:", Platform.OS);
console.log("HearClearNative available:", !!NativeModules.HearClearNative);
console.log("PermissionModule available:", !!NativeModules.PermissionModule);
console.log("Using real native module:", NativeService !== mockNativeModule);
console.log("============================");
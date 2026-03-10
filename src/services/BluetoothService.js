import { BleManager } from "react-native-ble-plx";
import { Platform, PermissionsAndroid, DeviceEventEmitter } from "react-native";
import { APP_CONSTANTS } from "../utils/constants";

class BluetoothService {
  constructor() {
    this.manager = new BleManager();
    this.connectedDevice = null;
    this.isScanning = false;
    this.devices = [];
    this.listeners = {};

    this.setupEventEmitter();
    this.setupEventListeners();
  }

  setupEventEmitter() {
    this.listeners = {};
    
    this.addListener = (event, callback) => {
      if (!this.listeners[event]) {
        this.listeners[event] = [];
      }
      this.listeners[event].push(callback);
      
      return {
        remove: () => this.removeListener(event, callback)
      };
    };

    this.removeListener = (event, callback) => {
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
      }
    };

    this.removeAllListeners = (event) => {
      if (event) {
        delete this.listeners[event];
      } else {
        this.listeners = {};
      }
    };

    // Alias for compatibility
    this.on = this.addListener;
    this.off = this.removeListener;
  }

  setupEventListeners() {
    // Monitor Bluetooth state
    this.manager.onStateChange((state) => {
      this.emit("bluetoothState", { state });
    }, true);

    // Device disconnected
    this.manager.onDeviceDisconnected((deviceId, error) => {
      console.log("Device disconnected:", deviceId);
      if (this.connectedDevice && this.connectedDevice.id === deviceId) {
        this.connectedDevice = null;
        this.emit("deviceDisconnected", { deviceId, error });
      }
    });
  }

  // FIXED: Event listener methods for NativeEventEmitter
  addEventListener(event, callback) {
    return this.addListener(event, callback);
  }

  removeEventListener(event, callback) {
    this.removeListener(event, callback);
  }

  // FIXED: Now detects system-connected Bluetooth headsets
  async getConnectedDevices() {
    // Existing app-managed device
    if (this.connectedDevice) return [this.connectedDevice];
    
    // NEW: Check system-connected Bluetooth headsets
    try {
      // For React Native BLE PLX, we need to check connected devices differently
      const devices = await this.manager.connectedDevices([]);
      
      // Filter for audio devices
      const audioDevices = devices.filter(device => {
        // Check if it's an audio device
        const name = device.name || device.localName || "";
        const lowerName = name.toLowerCase();
        
        const audioKeywords = [
          "headset", "headphone", "earbud", "airpod", "galaxy bud",
          "jbl", "sony", "bose", "sennheiser", "audio",
          "speaker", "sound", "music", "hear", "bt"
        ];
        
        // Check by name
        const hasAudioName = audioKeywords.some(keyword => 
          lowerName.includes(keyword)
        );
        
        // Check by service UUIDs (common audio services)
        const audioServices = [
          "0000110B-0000-1000-8000-00805F9B34FB", // Audio Source
          "0000110A-0000-1000-8000-00805F9B34FB", // A2DP Source
          "00001108-0000-1000-8000-00805F9B34FB", // Headset
          "0000111E-0000-1000-8000-00805F9B34FB", // Hands-Free
        ];
        
        const hasAudioService = device.serviceUUIDs?.some(uuid => 
          audioServices.includes(uuid.toUpperCase())
        );
        
        return hasAudioName || hasAudioService || device.isConnectable;
      });
      
      if (audioDevices.length > 0) {
        // Format the devices
        const formattedDevices = audioDevices.map(device => ({
          id: device.id,
          name: device.name || device.localName || 'Connected Headset',
          isConnected: true,
          isSystemConnected: true, // Mark as system-connected
          rssi: device.rssi,
          services: device.serviceUUIDs || []
        }));
        return formattedDevices;
      }
      
      return [];
    } catch (e) {
      console.log('System connected check failed', e);
      return [];
    }
  }

  async checkPermissions() {
    if (Platform.OS === "android") {
      try {
        const apiLevel = Platform.Version;

        if (apiLevel >= 31) {
          const permissions = [
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ];

          const results = await PermissionsAndroid.requestMultiple(permissions);
          return Object.values(results).every(
            (result) => result === PermissionsAndroid.RESULTS.GRANTED,
          );
        } else {
          const permissions = [
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ];

          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: "Location Permission",
              message: "Bluetooth scanning requires location permission",
              buttonNeutral: "Ask Me Later",
              buttonNegative: "Cancel",
              buttonPositive: "OK",
            },
          );

          return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
      } catch (error) {
        console.error("Permission error:", error);
        return false;
      }
    }

    return true;
  }

  async startScanning(onDeviceFound) {
    if (this.isScanning) {
      console.log("Already scanning");
      return false;
    }

    try {
      const hasPermissions = await this.checkPermissions();
      if (!hasPermissions) {
        throw new Error("Bluetooth permissions not granted");
      }

      this.devices = [];
      this.isScanning = true;

      this.scanSubscription = this.manager.startDeviceScan(
        null,
        { scanMode: 2 },
        (error, device) => {
          if (error) {
            console.error("Scan error:", error);
            this.isScanning = false;
            this.emit("scanError", { error });
            return;
          }

          if (device && this.isAudioDevice(device)) {
            const deviceInfo = {
              id: device.id,
              name: device.name || "Unknown Device",
              localName: device.localName,
              rssi: device.rssi,
              isConnectable: device.isConnectable,
              manufacturerData: device.manufacturerData,
              serviceUUIDs: device.serviceUUIDs,
            };

            const existingIndex = this.devices.findIndex(
              (d) => d.id === device.id,
            );
            if (existingIndex === -1) {
              this.devices.push(deviceInfo);

              if (onDeviceFound) {
                onDeviceFound(deviceInfo);
              }

              this.emit("deviceFound", deviceInfo);
            }
          }
        },
      );

      setTimeout(() => {
        this.stopScanning();
      }, 15000);

      this.emit("scanStarted", {});
      return true;
    } catch (error) {
      console.error("Failed to start scanning:", error);
      this.isScanning = false;
      this.emit("scanError", { error });
      return false;
    }
  }

  isAudioDevice(device) {
    const name = device.name || device.localName || "";
    const lowerName = name.toLowerCase();

    const audioKeywords = [
      "headset",
      "headphone",
      "earbud",
      "airpod",
      "galaxy bud",
      "jbl",
      "sony",
      "bose",
      "sennheiser",
      "audio",
      "speaker",
      "sound",
      "music",
      "hear",
    ];

    const audioServices = [
      "0000110B-0000-1000-8000-00805F9B34FB",
      "0000110A-0000-1000-8000-00805F9B34FB",
      "00001108-0000-1000-8000-00805F9B34FB",
      "0000111E-0000-1000-8000-00805F9B34FB",
    ];

    const hasAudioName = audioKeywords.some((keyword) =>
      lowerName.includes(keyword),
    );

    const hasAudioService = device.serviceUUIDs?.some((uuid) =>
      audioServices.includes(uuid.toUpperCase()),
    );

    return hasAudioName || hasAudioService || device.isConnectable;
  }

  stopScanning() {
    if (this.scanSubscription) {
      this.scanSubscription.remove();
      this.scanSubscription = null;
    }

    this.manager.stopDeviceScan();
    this.isScanning = false;
    this.emit("scanStopped", { devices: this.devices.length });
  }

  async connectToDevice(deviceId) {
    try {
      console.log("Connecting to device:", deviceId);

      if (this.isScanning) {
        this.stopScanning();
      }

      const device = await this.manager.connectToDevice(deviceId, {
        requestMTU: 512,
        autoConnect: true,
        timeout: 10000,
      });

      await device.discoverAllServicesAndCharacteristics();

      this.connectedDevice = {
        id: device.id,
        name: device.name || "Unknown Device",
        localName: device.localName,
        isConnected: true,
        services: await device.services(),
        rssi: device.rssi,
      };

      this.emit("deviceConnected", this.connectedDevice);
      return this.connectedDevice;
    } catch (error) {
      console.error("Connection error:", error);
      this.emit("connectionError", { error, deviceId });
      throw error;
    }
  }

  async disconnectDevice() {
    if (this.connectedDevice) {
      try {
        await this.manager.cancelDeviceConnection(this.connectedDevice.id);
        this.connectedDevice = null;
        this.emit("deviceDisconnected", {});
        return true;
      } catch (error) {
        console.error("Disconnection error:", error);
        throw error;
      }
    }
    return false;
  }

  async isBluetoothEnabled() {
    try {
      const state = await this.manager.state();
      return state === "PoweredOn";
    } catch (error) {
      console.error("Bluetooth state check error:", error);
      return false;
    }
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }

    if (DeviceEventEmitter && DeviceEventEmitter.emit) {
      DeviceEventEmitter.emit(`bluetooth:${event}`, data);
    }
  }

  debugEventEmitter() {
    console.log("🔧 BluetoothService Event Emitter Status:");
    console.log("Total listeners:", Object.keys(this.listeners).length);
    Object.keys(this.listeners).forEach(event => {
      console.log(`  ${event}: ${this.listeners[event].length} listeners`);
    });
  }

  cleanup() {
    this.stopScanning();
    if (this.connectedDevice) {
      this.disconnectDevice();
    }
    this.removeAllListeners();
    console.log("✅ BluetoothService cleaned up");
  }

  getConnectedDevice() {
    return this.connectedDevice;
  }

  getDiscoveredDevices() {
    return this.devices;
  }

  isDeviceConnected() {
    return this.connectedDevice !== null;
  }
}

// Create instance
const bluetoothServiceInstance = new BluetoothService();

// Export all methods
export default {
  // Core methods
  isBluetoothEnabled: () => bluetoothServiceInstance.isBluetoothEnabled(),
  startScanning: (callback) => bluetoothServiceInstance.startScanning(callback),
  stopScanning: () => bluetoothServiceInstance.stopScanning(),
  connectToDevice: (deviceId) => bluetoothServiceInstance.connectToDevice(deviceId),
  disconnectDevice: () => bluetoothServiceInstance.disconnectDevice(),
  getConnectedDevices: () => bluetoothServiceInstance.getConnectedDevices(),
  
  // Event emitter methods (CRITICAL FIX)
  addEventListener: (event, callback) => bluetoothServiceInstance.addEventListener(event, callback),
  removeEventListener: (event, callback) => bluetoothServiceInstance.removeEventListener(event, callback),
  removeAllListeners: (event) => bluetoothServiceInstance.removeAllListeners(event),
  
  // Alias methods
  addListener: (event, callback) => bluetoothServiceInstance.addListener(event, callback),
  removeListener: (event, callback) => bluetoothServiceInstance.removeListener(event, callback),
  
  // Utility methods
  checkPermissions: () => bluetoothServiceInstance.checkPermissions(),
  isDeviceConnected: () => bluetoothServiceInstance.isDeviceConnected(),
  getConnectedDevice: () => bluetoothServiceInstance.getConnectedDevice(),
  cleanup: () => bluetoothServiceInstance.cleanup(),
  debugEventEmitter: () => bluetoothServiceInstance.debugEventEmitter(),
  
  // Direct instance access (for internal use)
  _instance: bluetoothServiceInstance
};
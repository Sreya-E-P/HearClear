import { NativeModules, NativeEventEmitter, Platform, DeviceEventEmitter } from "react-native";
import BackgroundTimer from "react-native-background-timer";
import BackgroundActions from "react-native-background-actions";
import AudioService from "./AudioProcessor";
import AzureService from "./AzureService";

class BackgroundService {
  constructor() {
    this.isRunning = false;
    this.backgroundTask = null;
    this.amplification = 5.0;
    this.noiseReduction = true;
    this.eventEmitter = null;
    this.eventListeners = [];
    this.bluetoothCheckInterval = null;

    if (NativeModules.HearClearNative) {
      console.log("✅ BackgroundService: Native module found - HearClearNative");
      this.eventEmitter = new NativeEventEmitter(NativeModules.HearClearNative);
    } else {
      console.warn("⚠️ BackgroundService: Native module NOT found - HearClearNative");
    }
  }

  optimizeAudioForHearingAid(options) {
    return {
      amplification: Math.max(1.0, Math.min(5.0, options.amplification || 2.0)),
      noiseReduction: options.noiseReduction !== false,
      enableTranscription: !!options.enableTranscription,
      enableTranslation: !!options.enableTranslation,
      targetLanguage: options.targetLanguage || 'es',
    };
  }

  static async getSystemConnectedDevice() {
    try {
      if (NativeModules.HearClearNative) {
        const deviceInfo = await NativeModules.HearClearNative.getConnectedDevices();
        if (deviceInfo.hasDevice) {
          return {
            name: deviceInfo.deviceName,
            id: deviceInfo.deviceType,
            isConnected: true,
            type: deviceInfo.deviceType
          };
        }
      }
      return null;
    } catch (error) {
      console.log("System device check:", error.message);
      return null;
    }
  }

  async startService(options = {}) {
    if (this.isRunning) {
      console.log("Background service already running");
      return true;
    }

    try {
      const {
        amplification = 2.0,
        noiseReduction = true,
        enableTranscription = true,
        enableTranslation = false,
        targetLanguage = "es",
        voiceBoost = true,
        professionalMode = true
      } = options;

      this.amplification = amplification;
      this.noiseReduction = noiseReduction;

      console.log("🚀 Starting background service with options:", options);

      const optimized = this.optimizeAudioForHearingAid(options);
      console.log("🔊 Optimized settings:", optimized);

      // ✅ FIXED: Start native service with correct 7 parameters
      if (Platform.OS === "android" && NativeModules.HearClearNative) {
        console.log("🤖 Starting native Android service...");
        try {
          const success = await NativeModules.HearClearNative.startHearingAssistance(
            amplification,                // 1: double amplification
            noiseReduction,               // 2: boolean noiseReduction
            voiceBoost,                   // 3: boolean voiceBoost
            enableTranscription,          // 4: boolean enableTranscription
            enableTranslation,            // 5: boolean enableTranslation
            targetLanguage,               // 6: String targetLanguage
            professionalMode              // 7: boolean professionalMode
          );

          if (!success) {
            console.warn("Native service start returned false");
          } else {
            console.log("✅ Native Android service started");
          }
        } catch (nativeError) {
          console.error("Native service error:", nativeError);
          // Continue with JavaScript audio processing
        }
      }

      // Apply native audio optimization
      if (NativeModules.HearClearNative && NativeModules.HearClearNative.optimizeAudioSettings) {
        await NativeModules.HearClearNative.optimizeAudioSettings();
      }

      // Start audio processing
      const audioStarted = await AudioService.startProcessing({
        amplification,
        noiseReduction,
        sampleRate: 16000,
      });

      if (!audioStarted) {
        throw new Error("Failed to start audio processing");
      }

      // Start background task for iOS
      if (Platform.OS === "ios") {
        await this.startBackgroundTask();
      }

      // Start Bluetooth monitoring
      this.startBluetoothMonitoring();

      // Start Azure services if enabled
      if (enableTranscription) {
        console.log("🌐 Starting Azure transcription services...");
        await this.startAzureServices(enableTranslation, targetLanguage);
      }

      this.isRunning = true;
      this.setupEventListeners();

      // Emit event that service started
      this.emitEvent("serviceStarted", {
        amplification: this.amplification,
        noiseReduction: this.noiseReduction,
        platform: Platform.OS,
      });

      console.log("🎉 Background service started successfully");
      return true;
    } catch (error) {
      console.error("❌ Failed to start background service:", error);
      await this.stopService();
      throw error;
    }
  }

  startBluetoothMonitoring() {
    if (this.bluetoothCheckInterval) {
      clearInterval(this.bluetoothCheckInterval);
    }

    this.bluetoothCheckInterval = setInterval(async () => {
      try {
        const device = await BackgroundService.getSystemConnectedDevice();
        if (device) {
          this.emitEvent("bluetoothDeviceUpdate", device);
        }
      } catch (error) {
        console.log("Bluetooth monitoring error:", error.message);
      }
    }, 3000);
  }

  async stopService() {
    if (!this.isRunning) {
      console.log("Service not running");
      return true;
    }

    try {
      console.log("🛑 Stopping background service...");

      // ✅ FIXED: Stop native service first
      if (Platform.OS === "android" && NativeModules.HearClearNative) {
        try {
          await NativeModules.HearClearNative.stopHearingAssistance();
          console.log("✅ Native Android service stopped");
        } catch (nativeError) {
          console.error("Error stopping native service:", nativeError);
        }
      }

      // Stop Bluetooth monitoring
      if (this.bluetoothCheckInterval) {
        clearInterval(this.bluetoothCheckInterval);
        this.bluetoothCheckInterval = null;
      }

      // Stop audio processing
      await AudioService.stopProcessing();

      // Stop Azure services
      await this.stopAzureServices();

      // Stop background task for iOS
      if (Platform.OS === "ios" && this.backgroundTask) {
        await BackgroundActions.stop();
        this.backgroundTask = null;
        console.log("📱 iOS background task stopped");
      }

      this.removeEventListeners();
      this.isRunning = false;

      // Emit event that service stopped
      this.emitEvent("serviceStopped", {});

      console.log("✅ Background service stopped successfully");
      return true;
    } catch (error) {
      console.error("❌ Failed to stop background service:", error);
      throw error;
    }
  }

  async updateSettings(settings) {
    if (!this.isRunning) {
      console.warn("Cannot update settings - service not running");
      return;
    }

    try {
      if (settings.amplification !== undefined) {
        this.amplification = settings.amplification;
        await AudioService.setAmplification(settings.amplification);

        if (Platform.OS === "android" && NativeModules.HearClearNative) {
          try {
            await NativeModules.HearClearNative.updateAudioSettings(
              settings.amplification,
              settings.noiseReduction !== undefined ? settings.noiseReduction : this.noiseReduction,
              true
            );
            console.log("Amplification updated:", settings.amplification);
          } catch (error) {
            console.error("Error updating native amplification:", error);
          }
        }
      }

      if (settings.noiseReduction !== undefined) {
        this.noiseReduction = settings.noiseReduction;
        await AudioService.setNoiseReduction(settings.noiseReduction);
        
        if (Platform.OS === "android" && NativeModules.HearClearNative) {
          try {
            await NativeModules.HearClearNative.updateAudioSettings(
              settings.amplification !== undefined ? settings.amplification : this.amplification,
              settings.noiseReduction,
              true
            );
          } catch (error) {
            console.error("Error updating native noise reduction:", error);
          }
        }
      }

      if (settings.enableTranscription !== undefined && AzureService.isConfigured()) {
        console.log("Updating transcription setting:", settings.enableTranscription);
        if (settings.enableTranscription) {
          await this.startAzureServices(false, "es");
        } else {
          await AzureService.stopTranscription();
        }
      }

      console.log("⚙️ Background service settings updated:", settings);
      
      // Emit update event
      this.emitEvent("settingsUpdated", settings);
    } catch (error) {
      console.error("❌ Failed to update settings:", error);
      throw error;
    }
  }

  async startAzureServices(enableTranslation = false, targetLanguage = "es") {
    try {
      console.log("🌐 Initializing Azure services...");
      
      if (!AzureService.isConfigured()) {
        console.log("Azure services not configured, skipping...");
        return;
      }

      // Initialize Azure
      const initialized = await AzureService.initialize();
      if (!initialized) {
        throw new Error("Failed to initialize Azure services");
      }

      // Force enable transcription
      if (AzureService.startTranscription) {
        console.log("🎤 Starting Azure transcription...");
        await AzureService.startTranscription();
        console.log("✅ Azure transcription started");
      }

      if (enableTranslation) {
        console.log("🌍 Starting real-time translation to", targetLanguage);
        this.emitEvent("azureStatus", { 
          status: "translation_enabled", 
          targetLanguage 
        });
      } else {
        console.log("🎤 Starting transcription only");
        this.emitEvent("azureStatus", { 
          status: "transcription_enabled" 
        });
      }

      console.log("✅ Azure services started in background");
    } catch (error) {
      console.error("❌ Failed to start Azure services:", error);
      this.emitEvent("error", { 
        type: "azure", 
        error: error.message 
      });
      throw error;
    }
  }

  async stopAzureServices() {
    try {
      console.log("🛑 Stopping Azure services...");
      
      if (AzureService.stopTranscription) {
        await AzureService.stopTranscription();
      }
      
      if (AzureService.stopTranslation) {
        await AzureService.stopTranslation();
      }
      
      // Cleanup Azure service
      if (AzureService.cleanup) {
        AzureService.cleanup();
      }
      
      console.log("✅ Azure services stopped");
      this.emitEvent("azureStatus", { status: "stopped" });
    } catch (error) {
      console.error("❌ Failed to stop Azure services:", error);
    }
  }

  async startBackgroundTask() {
    if (Platform.OS !== "ios") {
      return;
    }

    try {
      const options = {
        taskName: "HearClear Audio Processing",
        taskTitle: "HearClear is processing audio",
        taskDesc: "Real-time hearing assistance is active",
        taskIcon: {
          name: "ic_launcher",
          type: "mipmap",
        },
        color: "#2E7D32",
        linkingURI: "hearclear://",
        parameters: {
          amplification: this.amplification,
          noiseReduction: this.noiseReduction,
        },
      };

      this.backgroundTask = await BackgroundActions.start(async (taskData) => {
        console.log("📱 iOS background task started");
        
        await new Promise(async (resolve) => {
          let iteration = 0;
          
          while (BackgroundActions.isRunning()) {
            try {
              // Process audio in background
              await this.processAudioChunk();
              
              // Update notification every 10 iterations
              if (iteration % 10 === 0) {
                await BackgroundActions.updateNotification({
                  taskDesc: `Amplification: ${this.amplification}x • Noise Reduction: ${this.noiseReduction ? "ON" : "OFF"}`,
                });
              }
              
              iteration++;
              
              // Sleep to prevent battery drain
              await new Promise((res) => BackgroundTimer.setTimeout(res, 1000));
            } catch (error) {
              console.error("Background task error:", error);
            }
          }
          resolve();
        });
        
        console.log("📱 iOS background task ended");
      }, options);
      
      console.log("✅ iOS background task scheduled");
    } catch (error) {
      console.error("❌ Failed to start iOS background task:", error);
    }
  }

  async processAudioChunk() {
    // Simulate audio processing
    const audioLevel = Math.min(100, 20 + Math.random() * 60);
    const isTalking = audioLevel > 40;
    
    this.emitEvent("audioLevel", { 
      level: Math.round(audioLevel),
      isTalking,
      timestamp: Date.now()
    });
    
    return audioLevel;
  }

  setupEventListeners() {
    console.log("🔧 Setting up event listeners");
    
    // Listen to AudioService events
    if (AudioService && AudioService.on) {
      const audioListener = AudioService.on("audioData", (data) => {
        this.emitEvent("audioData", data);
      });
      this.eventListeners.push({ type: "audio", listener: audioListener });
    }

    // Listen to Azure transcription events
    if (AzureService && AzureService.on) {
      const azureListener = AzureService.on("transcription", (data) => {
        console.log("📡 Forwarding Azure transcription:", data.text?.substring(0, 50));
        this.emitEvent("azureTranscription", data);
      });
      this.eventListeners.push({ type: "azure", listener: azureListener });
    }

    // Listen to native module events if available
    if (this.eventEmitter) {
      const nativeAudioListener = this.eventEmitter.addListener(
        "audioData",
        (data) => {
          this.emitEvent("nativeAudioData", data);
        }
      );
      this.eventListeners.push({ type: "native", listener: nativeAudioListener });

      const nativeErrorListener = this.eventEmitter.addListener(
        "serviceError",
        (error) => {
          this.handleServiceError(error);
        }
      );
      this.eventListeners.push({ type: "native", listener: nativeErrorListener });
    }
  }

  removeEventListeners() {
    console.log("🧹 Removing event listeners");
    
    this.eventListeners.forEach(({ type, listener }) => {
      try {
        if (type === "native" && listener.remove) {
          listener.remove();
        } else if (type === "audio" && AudioService.off) {
          AudioService.off("audioData", listener);
        } else if (type === "azure" && AzureService.removeListener) {
          AzureService.removeListener("transcription", listener);
        }
      } catch (error) {
        console.error("Error removing listener:", error);
      }
    });
    
    this.eventListeners = [];
  }

  handleServiceError(error) {
    console.error("🔴 Service error:", error);
    this.emitEvent("serviceError", error);
    
    // Auto-stop on critical errors
    if (error.type === "critical") {
      console.warn("Critical error detected, stopping service...");
      this.stopService();
    }
  }

  emitEvent(eventName, data) {
    // Emit to DeviceEventEmitter
    if (DeviceEventEmitter && DeviceEventEmitter.emit) {
      DeviceEventEmitter.emit(`backgroundService:${eventName}`, data);
    }
    
    // Also log for debugging
    if (eventName === "azureTranscription") {
      console.log(`📡 Event emitted: ${eventName}`, data.text?.substring(0, 50) + "...");
    } else {
      console.log(`📡 Event emitted: ${eventName}`, data);
    }
  }

  async isServiceRunning() {
    if (Platform.OS === "android" && NativeModules.HearClearNative) {
      try {
        const isRunning = await NativeModules.HearClearNative.isServiceRunning();
        this.isRunning = isRunning;
        console.log("🔍 Native service running check:", isRunning);
        return isRunning;
      } catch (error) {
        console.error("Failed to check native service status:", error);
        return this.isRunning;
      }
    }
    
    console.log("🔍 JavaScript service running check:", this.isRunning);
    return this.isRunning;
  }

  async getAudioStats() {
    try {
      if (Platform.OS === "android" && NativeModules.HearClearNative) {
        const stats = await NativeModules.HearClearNative.getAudioStats();
        return {
          ...stats,
          platform: "android",
          source: "native"
        };
      }
      
      // Fallback to JavaScript audio stats
      if (AudioService.getStats) {
        const jsStats = await AudioService.getStats();
        return {
          ...jsStats,
          platform: Platform.OS,
          source: "javascript"
        };
      }
      
      return {
        platform: Platform.OS,
        source: "unknown",
        error: "No audio stats available"
      };
    } catch (error) {
      console.error("Error getting audio stats:", error);
      return {
        platform: Platform.OS,
        source: "error",
        error: error.message
      };
    }
  }

  getTranscriptionStatus() {
    return {
      isTranscribing: AzureService.isListening || false,
      lastResult: AzureService.lastResult || "",
      isConfigured: AzureService.isConfigured(),
      platform: Platform.OS
    };
  }
}

// Create singleton instance
const backgroundService = new BackgroundService();
export default backgroundService;
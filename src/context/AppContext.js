import React, { createContext, useReducer, useContext, useEffect } from "react";
import { DeviceEventEmitter, NativeModules } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const HearClearNative = NativeModules.HearClearNative || {};

// Initial state
const initialState = {
  // Service status
  isRunning: false,
  isProcessing: false,
  isInitializing: false,

  // Audio settings
  amplification: 5.0,
  noiseReduction: true,
  voiceBoost: true,
  audioQuality: "high",

  // Bluetooth
  bluetoothDevice: null,
  bluetoothConnected: false,

  // Azure transcription
  transcriptionText: "",
  lastTranscription: "",
  isTranscribing: false,
  lastTranscriptionTime: null,

  // Settings
  settings: {
    autoStart: false,
    backgroundMode: true,
    saveHistory: true,
    maxAmplification: 5.0,
    enableHaptics: true,
    enableSounds: true,
    theme: "light",
    enableLiveTranscription: true,
  },

  // Statistics
  stats: {
    totalUsageTime: 0,
    sessions: 0,
    lastSessionStart: null,
    lastSessionEnd: null,
    transcriptionsCount: 0,
  },

  // Errors
  errors: [],

  // UI state
  isDarkMode: false,
  isFirstLaunch: true,
};

// Action types
const START_SERVICE = "START_SERVICE";
const STOP_SERVICE = "STOP_SERVICE";
const SET_SERVICE_STATUS = "SET_SERVICE_STATUS";
const SET_PROCESSING = "SET_PROCESSING";
const SET_AMPLIFICATION = "SET_AMPLIFICATION";
const SET_NOISE_REDUCTION = "SET_NOISE_REDUCTION";
const SET_VOICE_BOOST = "SET_VOICE_BOOST";
const SET_BLUETOOTH_DEVICE = "SET_BLUETOOTH_DEVICE";
const SET_BLUETOOTH_CONNECTED = "SET_BLUETOOTH_CONNECTED";
const UPDATE_SETTINGS = "UPDATE_SETTINGS";
const ADD_ERROR = "ADD_ERROR";
const CLEAR_ERRORS = "CLEAR_ERRORS";
const UPDATE_STATS = "UPDATE_STATS";
const TOGGLE_THEME = "TOGGLE_THEME";
const SET_FIRST_LAUNCH = "SET_FIRST_LAUNCH";
const RESET = "RESET";
const UPDATE_TRANSCRIPTION = "UPDATE_TRANSCRIPTION";
const SET_TRANSCRIPTION_ENABLED = "SET_TRANSCRIPTION_ENABLED";
const CLEAR_TRANSCRIPTION = "CLEAR_TRANSCRIPTION";

// Reducer
const appReducer = (state, action) => {
  console.log("🔄 AppReducer:", action.type, action.payload || "");

  switch (action.type) {
    case START_SERVICE:
      return {
        ...state,
        isRunning: true,
        isProcessing: true,
        stats: {
          ...state.stats,
          sessions: state.stats.sessions + 1,
          lastSessionStart: new Date().toISOString(),
        },
      };

    case STOP_SERVICE:
      return {
        ...state,
        isRunning: false,
        isProcessing: false,
        isTranscribing: false,
        stats: {
          ...state.stats,
          lastSessionEnd: new Date().toISOString(),
        },
      };

    case SET_SERVICE_STATUS:
      return {
        ...state,
        isRunning: action.payload.isRunning,
        isProcessing: action.payload.isRunning,
      };

    case SET_PROCESSING:
      return {
        ...state,
        isProcessing: action.payload.isProcessing,
      };

    case SET_AMPLIFICATION:
      return {
        ...state,
        amplification: Math.min(
          action.payload.amplification,
          state.settings.maxAmplification
        ),
      };

    case SET_NOISE_REDUCTION:
      return {
        ...state,
        noiseReduction: action.payload.noiseReduction,
      };

    case SET_VOICE_BOOST:
      return {
        ...state,
        voiceBoost: action.payload.enabled,
      };

    case SET_BLUETOOTH_DEVICE:
      return {
        ...state,
        bluetoothDevice: action.payload.device,
        bluetoothConnected: !!action.payload.device,
      };

    case SET_BLUETOOTH_CONNECTED:
      return {
        ...state,
        bluetoothConnected: action.payload.connected,
      };

    case UPDATE_SETTINGS:
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload.settings,
        },
      };

    case UPDATE_TRANSCRIPTION:
      return {
        ...state,
        transcriptionText: action.payload.text,
        lastTranscription: action.payload.text,
        lastTranscriptionTime: new Date().toISOString(),
        stats: {
          ...state.stats,
          transcriptionsCount: state.stats.transcriptionsCount + 1,
        },
      };

    case SET_TRANSCRIPTION_ENABLED:
      return {
        ...state,
        isTranscribing: action.payload.enabled,
      };

    case CLEAR_TRANSCRIPTION:
      return {
        ...state,
        transcriptionText: "",
      };

    case ADD_ERROR:
      return {
        ...state,
        errors: [
          ...state.errors,
          {
            id: Date.now().toString(),
            message: action.payload.message,
            timestamp: new Date().toISOString(),
            type: action.payload.type || "error",
          },
        ].slice(-50),
      };

    case CLEAR_ERRORS:
      return {
        ...state,
        errors: [],
      };

    case UPDATE_STATS:
      return {
        ...state,
        stats: {
          ...state.stats,
          ...action.payload.stats,
        },
      };

    case TOGGLE_THEME:
      const newTheme = state.isDarkMode ? "light" : "dark";
      return {
        ...state,
        isDarkMode: !state.isDarkMode,
        settings: {
          ...state.settings,
          theme: newTheme,
        },
      };

    case SET_FIRST_LAUNCH:
      return {
        ...state,
        isFirstLaunch: action.payload.isFirstLaunch,
      };

    case RESET:
      return {
        ...initialState,
        isFirstLaunch: false,
      };

    default:
      return state;
  }
};

// Create context
export const AppContext = createContext();

// Provider component
export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load saved state from AsyncStorage
  const loadSavedState = async () => {
    try {
      const savedState = await AsyncStorage.getItem("@hearclear_app_state");
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        console.log("📱 Loaded saved state:", parsedState);

        // Restore settings
        if (parsedState.settings) {
          dispatch({
            type: UPDATE_SETTINGS,
            payload: { settings: parsedState.settings },
          });
        }

        // Restore audio settings
        if (parsedState.amplification) {
          dispatch({
            type: SET_AMPLIFICATION,
            payload: { amplification: parsedState.amplification },
          });
        }

        if (parsedState.noiseReduction !== undefined) {
          dispatch({
            type: SET_NOISE_REDUCTION,
            payload: { noiseReduction: parsedState.noiseReduction },
          });
        }

        // Restore theme
        if (parsedState.isDarkMode) {
          dispatch({ type: TOGGLE_THEME });
        }
      }
    } catch (error) {
      console.error("Failed to load app state:", error);
      dispatch({
        type: ADD_ERROR,
        payload: { message: "Failed to load saved settings", type: "warning" },
      });
    }
  };

  // Save state to AsyncStorage
  const saveState = async () => {
    try {
      const stateToSave = {
        amplification: state.amplification,
        noiseReduction: state.noiseReduction,
        voiceBoost: state.voiceBoost,
        settings: state.settings,
        stats: state.stats,
        isDarkMode: state.isDarkMode,
      };

      await AsyncStorage.setItem(
        "@hearclear_app_state",
        JSON.stringify(stateToSave)
      );
      console.log("💾 State saved successfully");
    } catch (error) {
      console.error("Failed to save app state:", error);
    }
  };

  // ✅ CRITICAL: Listen to Bluetooth events from Java
  useEffect(() => {
    console.log("🔧 Setting up event listeners...");

    // Bluetooth status listener
    const bluetoothListener = DeviceEventEmitter.addListener(
      "BluetoothStatusChanged",
      (data) => {
        console.log("🔵 Bluetooth Status Received:", data.connected);
        dispatch({
          type: SET_BLUETOOTH_CONNECTED,
          payload: { connected: data.connected },
        });
      }
    );

    // Service status events
    const serviceStartedListener = DeviceEventEmitter.addListener(
      "backgroundService:serviceStarted",
      (data) => {
        console.log("🎧 Service started event received:", data);
        dispatch({
          type: SET_SERVICE_STATUS,
          payload: { isRunning: true },
        });
      }
    );

    const serviceStoppedListener = DeviceEventEmitter.addListener(
      "backgroundService:serviceStopped",
      () => {
        console.log("🛑 Service stopped event received");
        dispatch({
          type: SET_SERVICE_STATUS,
          payload: { isRunning: false },
        });
      }
    );

    // Bluetooth device events
    const bluetoothDeviceListener = DeviceEventEmitter.addListener(
      "backgroundService:bluetoothDeviceUpdate",
      (device) => {
        console.log("📱 Bluetooth device update:", device?.name);
        dispatch({
          type: SET_BLUETOOTH_DEVICE,
          payload: { device },
        });
      }
    );

    // Settings update events
    const settingsUpdateListener = DeviceEventEmitter.addListener(
      "backgroundService:settingsUpdated",
      (settings) => {
        console.log("⚙️ Settings updated:", settings);
        if (settings.amplification !== undefined) {
          dispatch({
            type: SET_AMPLIFICATION,
            payload: { amplification: settings.amplification },
          });
        }
        if (settings.noiseReduction !== undefined) {
          dispatch({
            type: SET_NOISE_REDUCTION,
            payload: { noiseReduction: settings.noiseReduction },
          });
        }
      }
    );

    // Azure transcription events
    const azureTranscriptionListener = DeviceEventEmitter.addListener(
      "azure:transcription",
      (data) => {
        if (data.text) {
          console.log("📝 Azure transcription received:", data.text.substring(0, 50));
          dispatch({
            type: UPDATE_TRANSCRIPTION,
            payload: { text: data.text },
          });
        }
      }
    );

    // Audio level events
    const audioLevelListener = DeviceEventEmitter.addListener(
      "backgroundService:audioLevel",
      (data) => {
        // Can be used for audio visualization if needed
        console.log("🎵 Audio level:", data.level);
      }
    );

    // Debug events
    const debugListener = DeviceEventEmitter.addListener(
      "debug",
      (data) => {
        console.log("🔍 Debug Event:", data);
      }
    );

    // Cleanup
    return () => {
      bluetoothListener.remove();
      serviceStartedListener.remove();
      serviceStoppedListener.remove();
      bluetoothDeviceListener.remove();
      settingsUpdateListener.remove();
      azureTranscriptionListener.remove();
      audioLevelListener.remove();
      debugListener.remove();
    };
  }, []);

  // ✅ Check initial Bluetooth status
  useEffect(() => {
    const checkInitialBluetoothStatus = async () => {
      try {
        if (HearClearNative.getConnectedDevices) {
          const devices = await HearClearNative.getConnectedDevices();
          console.log("🔍 Initial Bluetooth check:", devices);
          if (devices && devices.isBluetoothScoOn) {
            dispatch({
              type: SET_BLUETOOTH_CONNECTED,
              payload: { connected: true },
            });
          }
        }
      } catch (error) {
        console.log("Bluetooth status check error:", error.message);
      }
    };

    checkInitialBluetoothStatus();
  }, []);

  // ✅ Check service status on mount
  useEffect(() => {
    const checkServiceStatus = async () => {
      try {
        if (HearClearNative.isServiceRunning) {
          const isRunning = await HearClearNative.isServiceRunning();
          console.log("🔍 Service status check:", isRunning);
          dispatch({
            type: SET_SERVICE_STATUS,
            payload: { isRunning },
          });
        }
      } catch (error) {
        console.log("Service status check error:", error.message);
      }
    };

    checkServiceStatus();
    loadSavedState();
  }, []);

  // Save state when relevant parts change
  useEffect(() => {
    saveState();
  }, [
    state.amplification,
    state.noiseReduction,
    state.voiceBoost,
    state.settings,
    state.stats,
    state.isDarkMode,
  ]);

  // Update usage time
  const updateUsageTime = () => {
    if (state.isRunning && state.stats.lastSessionStart) {
      const sessionStart = new Date(state.stats.lastSessionStart);
      const now = new Date();
      const sessionTime = Math.floor((now - sessionStart) / 1000);

      dispatch({
        type: UPDATE_STATS,
        payload: {
          stats: {
            totalUsageTime: state.stats.totalUsageTime + sessionTime,
          },
        },
      });
    }
  };

  // ✅ FIXED: Action creators with Native Module sync
  const startService = () => {
    dispatch({ type: START_SERVICE });
  };

  const stopService = () => {
    updateUsageTime();
    dispatch({ type: STOP_SERVICE });
  };

  const setServiceStatus = (isRunning) => {
    dispatch({
      type: SET_SERVICE_STATUS,
      payload: { isRunning },
    });
  };

  const setProcessing = (isProcessing) => {
    dispatch({
      type: SET_PROCESSING,
      payload: { isProcessing },
    });
  };

  const setAmplification = (amplification) => {
    dispatch({
      type: SET_AMPLIFICATION,
      payload: { amplification },
    });
    
    // ✅ SYNC WITH NATIVE MODULE
    if (HearClearNative && HearClearNative.setAudioParam) {
      try {
        HearClearNative.setAudioParam('gain', String(amplification))
          .then(() => console.log("🔊 Native gain updated to:", amplification))
          .catch(err => console.warn("⚠️ Failed to set native gain:", err.message));
      } catch (error) {
        console.warn("⚠️ Native module call failed:", error.message);
      }
    }
  };

  const setNoiseReduction = (noiseReduction) => {
    dispatch({
      type: SET_NOISE_REDUCTION,
      payload: { noiseReduction },
    });
    
    // ✅ SYNC WITH NATIVE MODULE
    if (HearClearNative && HearClearNative.setAudioParam) {
      try {
        HearClearNative.setAudioParam('noise_suppression', noiseReduction ? 'on' : 'off')
          .then(() => console.log("🔇 Noise reduction:", noiseReduction ? "ON" : "OFF"))
          .catch(err => console.warn("⚠️ Failed to set noise reduction:", err.message));
      } catch (error) {
        console.warn("⚠️ Native module call failed:", error.message);
      }
    }
  };

  const setVoiceBoost = (enabled) => {
    dispatch({
      type: SET_VOICE_BOOST,
      payload: { enabled },
    });
    
    // ✅ SYNC WITH NATIVE MODULE
    if (HearClearNative && HearClearNative.setAudioParam) {
      try {
        HearClearNative.setAudioParam('voice_boost', enabled ? 'on' : 'off')
          .then(() => console.log("🎤 Voice boost:", enabled ? "ON" : "OFF"))
          .catch(err => console.warn("⚠️ Failed to set voice boost:", err.message));
      } catch (error) {
        console.warn("⚠️ Native module call failed:", error.message);
      }
    }
  };

  const setBluetoothDevice = (device) => {
    dispatch({
      type: SET_BLUETOOTH_DEVICE,
      payload: { device },
    });
  };

  const setBluetoothConnected = (connected) => {
    dispatch({
      type: SET_BLUETOOTH_CONNECTED,
      payload: { connected },
    });
  };

  const updateSettings = (settings) => {
    dispatch({
      type: UPDATE_SETTINGS,
      payload: { settings },
    });
  };

  const updateTranscription = (text) => {
    dispatch({
      type: UPDATE_TRANSCRIPTION,
      payload: { text },
    });
  };

  const setTranscriptionEnabled = (enabled) => {
    dispatch({
      type: SET_TRANSCRIPTION_ENABLED,
      payload: { enabled },
    });
  };

  const clearTranscription = () => {
    dispatch({ type: CLEAR_TRANSCRIPTION });
  };

  const addError = (message, type = "error") => {
    dispatch({
      type: ADD_ERROR,
      payload: { message, type },
    });
  };

  const clearErrors = () => {
    dispatch({ type: CLEAR_ERRORS });
  };

  const toggleTheme = () => {
    dispatch({ type: TOGGLE_THEME });
  };

  const setFirstLaunch = (isFirstLaunch) => {
    dispatch({
      type: SET_FIRST_LAUNCH,
      payload: { isFirstLaunch },
    });
  };

  const resetApp = () => {
    dispatch({ type: RESET });
  };

  // Value object with all actions
  const value = {
    state,
    actions: {
      startService,
      stopService,
      setServiceStatus,
      setProcessing,
      setAmplification,
      setNoiseReduction,
      setVoiceBoost,
      setBluetoothDevice,
      setBluetoothConnected,
      updateSettings,
      updateTranscription,
      setTranscriptionEnabled,
      clearTranscription,
      addError,
      clearErrors,
      updateUsageTime,
      toggleTheme,
      setFirstLaunch,
      resetApp,
    },
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Custom hook to use the app context
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};

export default AppContext;
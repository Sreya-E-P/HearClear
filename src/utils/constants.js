export const APP_CONSTANTS = {
  // App Info
  APP_NAME: "HearClear",
  APP_VERSION: "3.0.0",

  // Audio
  AUDIO: {
    MIN_AMPLIFICATION: 1.0,
    MAX_AMPLIFICATION: 5.0,
    DEFAULT_AMPLIFICATION: 2.0,
    AMPLIFICATION_STEP: 0.1,
    SAMPLE_RATE: 16000,
    BUFFER_SIZE: 4096,
  },

  // Bluetooth
  BLUETOOTH: {
    SCAN_TIMEOUT: 10000, // 10 seconds
    SERVICE_UUIDS: [
      "00001101-0000-1000-8000-00805F9B34FB", // Serial Port
      "0000110B-0000-1000-8000-00805F9B34FB", // Audio Source
      "0000110A-0000-1000-8000-00805F9B34FB", // A2DP Source
    ],
  },

  // Azure
  AZURE: {
    MAX_TRANSCRIPTION_LENGTH: 500,
    TRANSLATION_TIMEOUT: 5000,
    CONNECTION_TIMEOUT: 10000,
  },

  // UI
  UI: {
    ANIMATION_DURATION: 300,
    DEBOUNCE_DELAY: 300,
    NOTIFICATION_DURATION: 3000,
  },

  // Storage Keys
  STORAGE_KEYS: {
    SETTINGS: "@hearclear_settings",
    TRANSCRIPTIONS: "@hearclear_transcriptions",
    DEVICE_HISTORY: "@hearclear_device_history",
    USER_PREFERENCES: "@hearclear_user_prefs",
  },

  // Feature Flags
  FEATURES: {
    ENABLE_BACKGROUND_PROCESSING: true,
    ENABLE_AZURE_INTEGRATION: true,
    ENABLE_BLUETOOTH_AUDIO: true,
    ENABLE_REAL_TIME_TRANSCRIPTION: true,
  },
};

// Environment presets
export const ENVIRONMENT_PRESETS = [
  {
    id: "quiet",
    name: "Quiet Room",
    amplification: 1.5,
    noiseReduction: false,
    icon: "home",
    color: "#4CAF50",
  },
  {
    id: "normal",
    name: "Office/Cafe",
    amplification: 2.0,
    noiseReduction: true,
    icon: "work",
    color: "#2196F3",
  },
  {
    id: "noisy",
    name: "Restaurant",
    amplification: 3.0,
    noiseReduction: true,
    icon: "restaurant",
    color: "#FF9800",
  },
  {
    id: "loud",
    name: "Concert/Event",
    amplification: 4.0,
    noiseReduction: true,
    icon: "music-note",
    color: "#F44336",
  },
];

// Language options for translation
export const LANGUAGES = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "es", name: "Spanish", flag: "🇪🇸" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "de", name: "German", flag: "🇩🇪" },
  { code: "zh", name: "Chinese", flag: "🇨🇳" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
  { code: "pt", name: "Portuguese", flag: "🇵🇹" },
];

export default APP_CONSTANTS;

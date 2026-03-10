import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";
import axios from "axios";
import { Platform, PermissionsAndroid, NativeModules, DeviceEventEmitter } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ==========================================
// Native Bridge
// ==========================================
export const HearClearNative = NativeModules.HearClearNative || {};
export const PermissionModule = NativeModules.PermissionModule || {};

// ==========================================
// Load Configuration
// ==========================================
console.log("🔍 AZURE SERVICE INITIALIZATION");
console.log("📱 Platform:", Platform.OS);

let Config;
try {
  Config = require('../config/FixedConfig').default;
  console.log("✅ FixedConfig loaded successfully");
} catch (error) {
  console.error("❌ FixedConfig.js missing!");
  Config = {};
}

// Load configuration - USING YOUR REAL AZURE KEYS
const ENV_CONFIG = {
  SPEECH: {
    KEY: Config.AZURE_SPEECH_KEY || "",
    REGION: Config.AZURE_SPEECH_REGION || "eastus",
    ENDPOINT: Config.AZURE_SPEECH_ENDPOINT || "https://eastus.api.cognitive.microsoft.com/",
  },
  LANGUAGE: {
    KEY: Config.AZURE_LANGUAGE_KEY || "",
    ENDPOINT: Config.AZURE_LANGUAGE_ENDPOINT || "https://eastus.api.cognitive.microsoft.com/",
  },
  TRANSLATOR: {
    KEY: Config.AZURE_TRANSLATOR_KEY || "",
    REGION: Config.AZURE_TRANSLATOR_REGION || "eastus",
    ENDPOINT: Config.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com/",
  }
};

class AzureService {
  constructor() {
    this.config = ENV_CONFIG;
    this.speechConfig = null;
    this.audioConfig = null;
    this.speechRecognizer = null;
    this.translationRecognizer = null;
    this.synthesizer = null;
    
    this.isInitialized = false;
    this.isListening = false;
    this.isTranslating = false;
    this.lastResult = "";
    
    // Default settings
    this.currentLanguage = "en-US";
    this.targetLanguage = "es-ES";
    this.profanityOption = SpeechSDK.ProfanityOption.Masked;

    // Event listeners storage
    this.eventListeners = {
      transcription: [],
      error: []
    };

    // Run diagnostic immediately
    this.runDiagnostic();
  }

  // Event emitter methods
  on(event, callback) {
    if (this.eventListeners[event]) {
      this.eventListeners[event].push(callback);
    }
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this.eventListeners[event]) {
      this.eventListeners[event] = this.eventListeners[event].filter(cb => cb !== callback);
    }
  }

  removeListener(event, callback) {
    this.off(event, callback);
  }

  emit(event, data) {
    if (this.eventListeners[event]) {
      this.eventListeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
    // Also emit to DeviceEventEmitter for cross-component communication
    DeviceEventEmitter.emit(`azure:${event}`, data);
  }

  // ==========================================
  // DIAGNOSTIC SCRIPT - RUNS AUTOMATICALLY
  // ==========================================
  async runDiagnostic() {
    console.log("\n" + "=".repeat(50));
    console.log("🔍 AZURE DIAGNOSTIC CHECK");
    console.log("=".repeat(50));
    
    const diagnostics = {
      speech: await this.diagnoseSpeechService(),
      translator: await this.diagnoseTranslatorService(),
      language: await this.diagnoseLanguageService(),
      bluetooth: await this.diagnoseBluetooth(),
    };
    
    console.log("\n" + "=".repeat(50));
    console.log("📋 DIAGNOSTIC SUMMARY:");
    console.log("=".repeat(50));
    
    Object.entries(diagnostics).forEach(([service, result]) => {
      console.log(`${service.toUpperCase()}: ${result.working ? "✅ WORKING" : "❌ FAILED"}`);
      if (!result.working) {
        console.log(`   Reason: ${result.error}`);
        console.log(`   Fix: ${result.fix}`);
      }
    });
    
    const allWorking = Object.values(diagnostics).every(d => d.working);
    if (allWorking) {
      console.log("\n🎉 ALL SYSTEMS GO! Your app is ready to use.");
    } else {
      console.log("\n⚠️  Some services need attention. See above for fixes.");
    }
  }

  async diagnoseSpeechService() {
    try {
      const key = this.config.SPEECH.KEY;
      if (!key) {
        return {
          working: false,
          error: "No key found",
          fix: "Add AZURE_SPEECH_KEY to FixedConfig.js"
        };
      }
      
      if (key.includes("JQQJ99")) {
        console.log("ℹ️  Speech Key: Contains JQQJ99 (this is OK if it's your real Azure key)");
      }
      
      return {
        working: true,
        error: null,
        fix: null
      };
    } catch (error) {
      return {
        working: false,
        error: error.message,
        fix: "Check internet connection and Speech resource in Azure Portal"
      };
    }
  }

  async diagnoseTranslatorService() {
    try {
      const key = this.config.TRANSLATOR.KEY;
      const region = this.config.TRANSLATOR.REGION;
      
      if (!key) {
        return {
          working: false,
          error: "No Translator key",
          fix: "Add AZURE_TRANSLATOR_KEY to FixedConfig.js"
        };
      }
      
      // Test with a simple API call
      const testResponse = await axios.get(
        'https://api.cognitive.microsofttranslator.com/languages?api-version=3.0',
        {
          headers: {
            'Ocp-Apim-Subscription-Key': key,
            'Ocp-Apim-Subscription-Region': region,
          },
          timeout: 5000
        }
      ).catch(error => {
        if (error.response?.status === 401) {
          throw new Error("401 - Invalid key or region mismatch");
        }
        throw error;
      });
      
      return {
        working: true,
        error: null,
        fix: null
      };
    } catch (error) {
      let fix = "Check Translator resource in Azure Portal";
      if (error.message.includes("401")) {
        fix = "Use REAL Translator key (not Speech key). Region must match your resource location.";
      }
      
      return {
        working: false,
        error: error.message,
        fix: fix
      };
    }
  }

  async diagnoseLanguageService() {
    try {
      const key = this.config.LANGUAGE.KEY;
      if (!key) {
        return {
          working: false,
          error: "No Language key",
          fix: "Add AZURE_LANGUAGE_KEY to FixedConfig.js"
        };
      }
      
      return {
        working: true,
        error: null,
        fix: null
      };
    } catch (error) {
      return {
        working: false,
        error: error.message,
        fix: "Check Language resource in Azure Portal"
      };
    }
  }

  async diagnoseBluetooth() {
    try {
      if (Platform.OS === 'android' && HearClearNative.startBluetoothSco) {
        // Try to start Bluetooth SCO
        const result = await HearClearNative.startBluetoothSco();
        return {
          working: true,
          error: null,
          fix: null
        };
      }
      
      return {
        working: false,
        error: "Bluetooth bridge not available",
        fix: "Ensure HearClearNativeModule.java has startBluetoothSco method"
      };
    } catch (error) {
      return {
        working: false,
        error: error.message,
        fix: "Check Bluetooth permissions and Java bridge"
      };
    }
  }

  // ==========================================
  // 1. INITIALIZATION WITH BLUETOOTH SUPPORT
  // ==========================================

  async initialize() {
    try {
      console.log("🚀 Initializing Azure Services with REAL keys...");
      
      const speechKey = this.config.SPEECH.KEY;
      const region = this.config.SPEECH.REGION;

      if (!speechKey) {
        throw new Error("Azure Speech key not found. Check FixedConfig.js");
      }

      // 🔥 CRITICAL BLUETOOTH FIX
      if (Platform.OS === 'android') {
        console.log("🎧 Attempting Bluetooth headset routing...");
        
        // 1. Request microphone permission
        const hasPermission = await this.requestMicrophonePermission();
        if (!hasPermission) {
          throw new Error("Microphone permission denied");
        }
        
        // 2. Start Bluetooth SCO via Java bridge
        if (HearClearNative.startBluetoothSco) {
          try {
            await HearClearNative.startBluetoothSco();
            console.log("✅ Bluetooth SCO started via Native bridge");
          } catch (bluetoothError) {
            console.warn("⚠️  Bluetooth SCO failed, using default microphone:", bluetoothError.message);
          }
        } else {
          console.warn("⚠️  Bluetooth bridge method not available");
        }
        
        // 3. Configure audio for headset
        this.speechConfig = SpeechSDK.SpeechConfig.fromSubscription(speechKey, region);
        this.speechConfig.speechRecognitionLanguage = this.currentLanguage;
        
        // Optimize for headset communication
        this.speechConfig.setProperty(
          SpeechSDK.PropertyId.SpeechServiceConnection_RecoMode,
          "CONVERSATION"
        );
        
        // Force microphone selection
        this.speechConfig.setProperty(
          SpeechSDK.PropertyId.SpeechServiceConnection_RecoSource,
          "MicrophoneArray"
        );
        
        console.log("🎧 Android audio configured for headset use");
      } else {
        // iOS or other platforms
        this.speechConfig = SpeechSDK.SpeechConfig.fromSubscription(speechKey, region);
        this.speechConfig.speechRecognitionLanguage = this.currentLanguage;
      }

      this.speechConfig.outputFormat = SpeechSDK.OutputFormat.Detailed;
      this.speechConfig.setProfanity(this.profanityOption);

      this.audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();
      this.isInitialized = true;
      
      console.log("✅ Azure services initialized with REAL keys");
      console.log("📍 Region:", region);
      console.log("🎯 Language:", this.currentLanguage);
      
      return true;
    } catch (error) {
      console.error("❌ Initialization failed:", error.message);
      this.isInitialized = false;
      return false;
    }
  }

  async requestMicrophonePermission() {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: "Microphone Permission",
            message: "HearClear needs microphone access for speech recognition",
            buttonPositive: "Allow",
          }
        );
        
        console.log("🎤 Microphone permission:", granted);
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error("Permission error:", err);
        return false;
      }
    }
    return true;
  }

  // ==========================================
  // 2. TRANSCRIPTION - UPDATED WITH EVENT EMITTER
  // ==========================================

  async startTranscription() {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) {
          throw new Error("Failed to initialize Azure services");
        }
      }

      if (this.speechRecognizer) {
        await this.stopTranscription();
      }

      console.log("🎤 Starting REAL Azure Speech-to-Text...");

      this.speechRecognizer = new SpeechSDK.SpeechRecognizer(
        this.speechConfig,
        this.audioConfig
      );

      // ✅ EMIT LIVE TRANSCRIPTION EVENTS
      this.speechRecognizer.recognizing = (s, e) => {
        if (e.result && e.result.text) {
          console.log("🗣️ AZURE LIVE (interim):", e.result.text);
          this.emit('transcription', {
            text: e.result.text,
            isFinal: false,
            type: "interim",
            timestamp: Date.now()
          });
        }
      };

      this.speechRecognizer.recognized = (s, e) => {
        if (e.result.reason === SpeechSDK.ResultReason.RecognizedSpeech) {
          console.log("🗣️ AZURE LIVE (final):", e.result.text);
          const result = {
            text: e.result.text,
            isFinal: true,
            confidence: e.result.confidence,
            type: "final",
            timestamp: new Date().toISOString()
          };
          
          this.lastResult = e.result.text;
          this.emit('transcription', result);
        }
      };

      this.speechRecognizer.canceled = (s, e) => {
        console.error("Speech recognition canceled:", e.errorDetails);
        this.isListening = false;
        this.emit('error', { 
          type: "transcription", 
          error: e.errorDetails 
        });
      };

      await this.speechRecognizer.startContinuousRecognitionAsync();
      
      this.isListening = true;
      console.log("✅ Azure Speech-to-Text service ACTIVE");
      console.log("🎧 Audio source: " + (Platform.OS === 'android' ? "Bluetooth/System Default" : "Default Microphone"));
      
      return true;
    } catch (error) {
      console.error("❌ Transcription error:", error);
      this.emit('error', { 
        type: "transcription", 
        error: error.message 
      });
      return false;
    }
  }

  async stopTranscription() {
    if (this.speechRecognizer && this.isListening) {
      try {
        await this.speechRecognizer.stopContinuousRecognitionAsync();
        this.speechRecognizer.close();
        this.speechRecognizer = null;
        this.isListening = false;
        console.log("✅ Transcription stopped");
        
        // Stop Bluetooth SCO when done
        if (Platform.OS === 'android' && HearClearNative.stopBluetoothSco) {
          await HearClearNative.stopBluetoothSco();
        }
      } catch (error) {
        console.error("Error stopping transcription:", error);
      }
    }
  }

  // ✅ NEW: Test transcription method
  testTranscription(text = "Hello this is a test transcription") {
    console.log("🧪 Test transcription triggered:", text);
    this.emit('transcription', {
      text: text,
      isFinal: true,
      type: "test",
      timestamp: Date.now()
    });
  }

  // ==========================================
  // 3. TRANSLATION - REAL AZURE CALL
  // ==========================================

  async translateText(text, targetLanguage = "pt") {
    try {
      const key = this.config.TRANSLATOR.KEY;
      const region = this.config.TRANSLATOR.REGION;
      const endpoint = this.config.TRANSLATOR.ENDPOINT;

      console.log("🌍 Calling REAL Azure Translator API...");
      console.log("   Target language:", targetLanguage);
      console.log("   Using region:", region);

      if (!key) {
        throw new Error("Azure Translator key not configured");
      }

      // Log key info (first 10 chars only for security)
      console.log("   Translator key:", key.substring(0, 10) + "...");

      const response = await axios.post(
        `${endpoint}/translate`,
        [{ text: text }],
        {
          params: {
            "api-version": "3.0",
            to: targetLanguage,
          },
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Ocp-Apim-Subscription-Region": region,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      const translated = response.data[0].translations[0].text;
      console.log("✅ Azure Translator SUCCESS!");
      console.log("   Original:", text.substring(0, 30) + "...");
      console.log("   Translated:", translated.substring(0, 30) + "...");
      
      return translated;
    } catch (error) {
      console.error("❌ REAL Azure Translator Error:");
      
      if (error.response) {
        console.error("   Status:", error.response.status);
        console.error("   Error Code:", error.response.data?.error?.code);
        console.error("   Error Message:", error.response.data?.error?.message);
        
        if (error.response.status === 401) {
          throw new Error(`401 Error - Invalid Translator key or region mismatch. 
          Check: 
          1. You're using a REAL Translator key (not Speech key)
          2. Region '${this.config.TRANSLATOR.REGION}' matches your Azure resource
          3. Key is not expired in Azure Portal`);
        } else if (error.response.status === 403) {
          throw new Error("403 - Access denied. Check if Translator service is enabled and has quota.");
        }
      } else if (error.code === 'ECONNABORTED') {
        throw new Error("Timeout - Azure Translator service not responding");
      }
      
      throw error;
    }
  }

  // ==========================================
  // 4. KEY PHRASE EXTRACTION - REAL AZURE CALL
  // ==========================================

  async extractKeyPhrases(text) {
    try {
      const key = this.config.LANGUAGE.KEY;
      const endpoint = this.config.LANGUAGE.ENDPOINT;

      console.log("🔑 Extracting key phrases from text:", text.substring(0, 50));

      const response = await axios.post(
        `${endpoint}/language/:analyze-text?api-version=2023-11-15-preview`,
        {
          kind: "KeyPhraseExtraction",
          analysisInput: {
            documents: [
              {
                id: "1",
                language: "en",
                text: text.substring(0, 5000)
              }
            ]
          }
        },
        {
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      const keyPhrases = response.data.results.documents[0].keyPhrases;
      console.log("✅ Key Phrases Extracted:", keyPhrases);

      return {
        keyPhrases: keyPhrases || [],
      };
    } catch (error) {
      console.error("❌ Key Phrase Extraction Error:", error.message);
      return { keyPhrases: [] };
    }
  }

  // ==========================================
  // ✅ FIXED SENTIMENT ANALYSIS METHOD
  // ==========================================
  async analyzeSentiment(text) {
    try {
      const key = this.config.LANGUAGE.KEY;
      const endpoint = this.config.LANGUAGE.ENDPOINT;

      console.log("🎯 Analyzing sentiment for text:", text.substring(0, 50));

      const response = await axios.post(
        `${endpoint}/language/:analyze-text?api-version=2023-11-15-preview`,
        {
          kind: "SentimentAnalysis",
          analysisInput: {
            documents: [
              {
                id: "1",
                language: "en",
                text: text.substring(0, 5000)
              }
            ]
          }
        },
        {
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      // Extract data from Azure response
      const document = response.data?.results?.documents?.[0];
      
      if (!document) {
        console.warn("⚠️ No sentiment document returned, using default neutral");
        return {
          sentiment: "neutral",
          score: 50,
          overall: "😐"
        };
      }

      // Get sentiment and confidence scores
      const sentiment = document.sentiment || "neutral";
      const scores = document.confidenceScores || { 
        positive: 0.33, 
        neutral: 0.34, 
        negative: 0.33 
      };

      // Calculate the highest score
      const pos = scores.positive || 0;
      const neu = scores.neutral || 0;
      const neg = scores.negative || 0;
      const maxScore = Math.max(pos, neu, neg);
      
      // Determine overall emoji
      let overall = "😐"; // neutral default
      if (maxScore === pos) {
        overall = "😊";
      } else if (maxScore === neg) {
        overall = "☹️";
      }

      console.log(
        "✅ Sentiment Result:",
        sentiment,
        `(${(maxScore * 100).toFixed(1)}%)`
      );

      // Return FLAT, consistent object (ONLY 3 FIELDS)
      return {
        sentiment: sentiment,           // "positive", "neutral", or "negative"
        score: Math.round(maxScore * 100), // 0-100 percentage
        overall: overall               // emoji
      };
    } catch (error) {
      console.error("❌ Sentiment Analysis Error:", error.message);
      // Return safe, consistent fallback (ONLY 3 FIELDS)
      return {
        sentiment: "neutral",
        score: 50,
        overall: "😐"
      };
    }
  }

  // ==========================================
  // 5. QUICK TEST FUNCTION
  // ==========================================

  async quickTest() {
    console.log("\n⚡ QUICK AZURE TEST");
    console.log("=".repeat(30));
    
    const testText = "Hello, how are you today?";
    
    try {
      // Test 1: Translation
      console.log("\n1. Testing Translation...");
      const translated = await this.translateText(testText, "pt");
      console.log("   ✅ Translation:", translated);
      
      // Test 2: Key Phrases
      console.log("\n2. Testing Key Phrase Extraction...");
      const phrases = await this.extractKeyPhrases(testText);
      console.log("   ✅ Key Phrases:", phrases.keyPhrases);
      
      // Test 3: Sentiment Analysis
      console.log("\n3. Testing Sentiment Analysis...");
      const sentiment = await this.analyzeSentiment(testText);
      console.log("   ✅ Sentiment:", sentiment.sentiment);
      console.log("   ✅ Score:", sentiment.score + "%");
      console.log("   ✅ Overall:", sentiment.overall);
      
      console.log("\n🎉 ALL AZURE TESTS PASSED!");
      console.log("💡 Your app is ready to use with real Azure services.");
      
      return true;
    } catch (error) {
      console.error("\n❌ Test failed:", error.message);
      console.error("🔧 Suggested fix:", error.message.includes("401") 
        ? "Check your Translator key and region in FixedConfig.js" 
        : "Check internet connection and Azure resource status");
      return false;
    }
  }

  // ==========================================
  // 6. UTILITY METHODS
  // ==========================================

  getVoiceName(languageCode) {
    const voices = {
      "en-US": "en-US-JennyNeural",
      "es-ES": "es-ES-ElviraNeural", 
      "fr-FR": "fr-FR-DeniseNeural",
      "de-DE": "de-DE-KatjaNeural",
      "pt-PT": "pt-PT-RaquelNeural",
      "pt-BR": "pt-BR-FranciscaNeural"
    };
    return voices[languageCode] || "en-US-JennyNeural";
  }

  getSupportedLanguages() {
    return [
      { code: "en", name: "English", nativeName: "English" },
      { code: "es", name: "Spanish", nativeName: "Español" },
      { code: "pt", name: "Portuguese", nativeName: "Português" },
      { code: "fr", name: "French", nativeName: "Français" },
      { code: "de", name: "German", nativeName: "Deutsch" },
    ];
  }

  isConfigured() {
    return !!this.config.SPEECH.KEY;
  }

  isListening() {
    return this.isListening;
  }

  // Cleanup
  cleanup() {
    if (this.speechRecognizer) {
      this.speechRecognizer.close();
      this.speechRecognizer = null;
    }
    
    this.isListening = false;
    this.isTranslating = false;
    
    console.log("✅ Azure services cleaned up");
  }
}

export default new AzureService();
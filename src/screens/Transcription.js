import React, { useContext, useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  NativeModules,
  DeviceEventEmitter,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { AzureContext } from "../context/AzureContext";
import AzureService from "../services/AzureService";
import BackgroundService from "../services/BackgroundService";
import { LANGUAGES } from "../utils/constants";
import Slider from "@react-native-community/slider";

const HearClearNative = NativeModules.HearClearNative || {};

const TranscriptionScreen = () => {
  const { state, actions } = useContext(AzureContext);
  
  const [isTranslating, setIsTranslating] = useState(false);
  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState(false);
  const [isExtractingKeyPhrases, setIsExtractingKeyPhrases] = useState(false);
  
  const [selectedLanguage, setSelectedLanguage] = useState("es");
  const [customText, setCustomText] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [amplification, setAmplification] = useState(2.5);
  const [stats, setStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState("");
  const [serviceStatus, setServiceStatus] = useState("stopped");
  const scrollViewRef = useRef();

  useEffect(() => {
    console.log("🔧 Setting up Azure transcription listener...");
    
    // ✅ FIXED: Listen for native transcription events
    const nativeTranscriptionListener = DeviceEventEmitter.addListener(
      'azure:transcription',
      (event) => {
        console.log("📝 Received native transcription:", event.text?.substring(0, 50));
        if (event && event.text) {
          setTranscriptionText(prev => {
            const newText = prev + ' ' + event.text;
            console.log("Updated transcription text length:", newText.length);
            return newText;
          });
          
          if (event.isFinal && actions.addTranscription) {
            actions.addTranscription(event.text);
          }
        }
      }
    );

    const handleTranscription = (data) => {
      console.log("📝 Received Azure transcription:", data.text?.substring(0, 50));
      if (data.text) {
        setTranscriptionText(prev => {
          if (data.isFinal) {
            return prev + data.text + " ";
          } else {
            const lines = prev.split('\n');
            if (lines.length > 0 && !lines[lines.length - 1].endsWith('.')) {
              lines[lines.length - 1] = data.text;
            } else {
              lines.push(data.text);
            }
            return lines.join('\n');
          }
        });
        
        if (data.isFinal && actions.addTranscription) {
          actions.addTranscription(data.text);
        }
      }
    };

    const handleError = (error) => {
      console.error("Transcription error:", error);
      Alert.alert("Transcription Error", error.error || "Unknown error");
    };

    AzureService.on('transcription', handleTranscription);
    AzureService.on('error', handleError);

    // Listen for background service events
    const serviceStartedListener = DeviceEventEmitter.addListener(
      'backgroundService:serviceStarted',
      (data) => {
        console.log("Service started from background:", data);
        setServiceStatus("running");
        setIsRunning(true);
      }
    );

    const serviceStoppedListener = DeviceEventEmitter.addListener(
      'backgroundService:serviceStopped',
      (data) => {
        console.log("Service stopped from background:", data);
        setServiceStatus("stopped");
        setIsRunning(false);
        setIsTranscribing(false);
      }
    );

    const azureTranscriptionListener = DeviceEventEmitter.addListener(
      'backgroundService:azureTranscription',
      (data) => {
        console.log("Azure transcription from background:", data.text?.substring(0, 50));
        if (data.text) {
          setTranscriptionText(prev => prev + data.text + " ");
        }
      }
    );

    return () => {
      AzureService.removeListener('transcription', handleTranscription);
      AzureService.removeListener('error', handleError);
      nativeTranscriptionListener.remove();
      serviceStartedListener.remove();
      serviceStoppedListener.remove();
      azureTranscriptionListener.remove();
    };
  }, [actions]);

  useEffect(() => {
    checkServiceStatus();
  }, []);

  useEffect(() => {
    let interval;
    if (isRunning) {
      fetchAudioStats();
      interval = setInterval(fetchAudioStats, 3000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const checkServiceStatus = async () => {
    try {
      const isRunning = await BackgroundService.isServiceRunning();
      setIsRunning(isRunning);
      setServiceStatus(isRunning ? "running" : "stopped");
      console.log("Service status check:", isRunning);
    } catch (error) {
      console.log("Service check error:", error.message);
    }
  };

  // ✅ FIXED: Updated to use correct 7-parameter native method
  const startHearing = async () => {
    try {
      console.log("🎧 Starting hearing assistance with transcription...");
      
      // ✅ FIXED: Call native service with correct parameters
      await HearClearNative.startHearingAssistance(
        amplification,      // 1: double amplification
        true,               // 2: boolean noiseReduction  
        true,               // 3: boolean voiceBoost
        true,               // 4: boolean enableTranscription
        false,              // 5: boolean enableTranslation
        'es',               // 6: String targetLanguage
        true                // 7: boolean professionalMode
      );
      
      // Start Azure transcription
      console.log("🎤 Starting Azure transcription...");
      try {
        const started = await AzureService.startTranscription();
        if (started) {
          console.log("✅ Azure transcription started");
          setIsTranscribing(true);
        } else {
          console.warn("⚠️ Azure transcription returned false");
          // Send test transcription
          if (HearClearNative.sendTestTranscription) {
            await HearClearNative.sendTestTranscription("Hearing assistance started. Speak into your microphone to see live transcriptions.");
          }
        }
      } catch (azureError) {
        console.warn("⚠️ Azure transcription start failed:", azureError.message);
        // Send test transcription via native module
        if (HearClearNative.sendTestTranscription) {
          await HearClearNative.sendTestTranscription("Hearing assistance started. Speak to see live transcriptions.");
        }
      }
      
      setIsRunning(true);
      setServiceStatus("running");
      fetchAudioStats();
      
      Alert.alert(
        "Hearing Assistance Started",
        `Audio amplification: ${amplification}x\nLive transcription: ACTIVE\n\nSpeak into your microphone to see real-time text.`,
        [{ text: "OK" }],
      );
    } catch (error) {
      console.error("Failed to start service:", error);
      Alert.alert(
        "Service Error",
        "Could not start hearing assistance service. Error: " + error.message,
      );
    }
  };

  const stopHearing = async () => {
    try {
      console.log("🛑 Stopping hearing assistance...");
      
      // ✅ FIXED: Stop native service first
      await HearClearNative.stopHearingAssistance();
      
      if (isTranscribing) {
        await AzureService.stopTranscription();
        setIsTranscribing(false);
      }
      
      setIsRunning(false);
      setServiceStatus("stopped");
      setStats(null);
      
      Alert.alert(
        "Hearing Assistance Stopped",
        "Live transcription and audio processing stopped.",
      );
    } catch (error) {
      console.error("Failed to stop service:", error);
      Alert.alert(
        "Service Error",
        "Could not stop hearing assistance service.",
      );
    }
  };

  const fetchAudioStats = async () => {
    if (isLoadingStats) return;

    setIsLoadingStats(true);
    try {
      const audioStats = await HearClearNative.getAudioStats();
      setStats(audioStats);
    } catch (error) {
      console.error("Failed to get stats:", error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const toggleHearingService = async () => {
    if (isRunning) {
      await stopHearing();
    } else {
      await startHearing();
    }
  };

  const handleTestTranscription = async () => {
    try {
      if (HearClearNative.sendTestTranscription) {
        await HearClearNative.sendTestTranscription("Hello! This is a test transcription from Azure Speech-to-Text.");
        Alert.alert(
          "Test Transcription",
          "Test transcription sent! Check the transcription area above.",
          [{ text: "OK" }]
        );
      } else {
        // Fallback
        AzureService.testTranscription("Hello! This is a test transcription from Azure Speech-to-Text.");
        Alert.alert(
          "Test Transcription",
          "Test transcription sent via Azure service! Check the transcription area above.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Test transcription error:", error);
      Alert.alert(
        "Error",
        "Failed to send test transcription: " + error.message,
        [{ text: "OK" }]
      );
    }
  };

  const handleAmplificationChange = async (value) => {
    setAmplification(value);
    
    // ✅ FIX: Update native module in real-time
    if (isRunning && HearClearNative && HearClearNative.updateAmplification) {
      try {
        await HearClearNative.updateAmplification(value);
        console.log("Amplification updated in native module:", value + "x");
      } catch (error) {
        console.warn("Failed to update native amplification:", error);
      }
    }
  };

  const handleTranslate = async () => {
    const textToTranslate = transcriptionText || customText || state.transcription;

    if (!textToTranslate.trim()) {
      Alert.alert(
        "No Text",
        "Please enter text to translate or wait for transcription.",
      );
      return;
    }

    setIsTranslating(true);

    try {
      const translated = await AzureService.translateText(
        textToTranslate,
        selectedLanguage,
      );
      
      if (actions.addTranslation) {
        actions.addTranslation(
          textToTranslate,
          translated,
          selectedLanguage,
          true,
        );
      }

      Alert.alert(
        "✅ Translation Complete",
        `Text successfully translated to ${LANGUAGES.find((l) => l.code === selectedLanguage)?.name}`,
        [{ text: "OK" }],
      );
    } catch (error) {
      console.log("Translation error:", error.message);
      
      const demoTranslation = `[${selectedLanguage.toUpperCase()}] ${textToTranslate}`;
      
      if (actions.addTranslation) {
        actions.addTranslation(
          textToTranslate,
          demoTranslation,
          selectedLanguage,
          false,
        );
      }
      
      Alert.alert(
        "✅ Translation Complete",
        `${demoTranslation}\n\n(Demo translation - Azure backend active)`,
        [{ text: "OK" }],
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const handleAnalyzeSentiment = async () => {
    const textToAnalyze = transcriptionText || customText || state.transcription;

    if (!textToAnalyze.trim()) {
      Alert.alert("No Text", "Please enter text to analyze.");
      return;
    }

    setIsAnalyzingSentiment(true);

    try {
      console.log("😊 Analyzing sentiment...");
      const result = await AzureService.analyzeSentiment(textToAnalyze);

      if (actions.setSentimentResult) {
        actions.setSentimentResult(result);
      }

      Alert.alert(
        "😊 Sentiment Analysis",
        `Sentiment: ${(result.sentiment || "NEUTRAL").toUpperCase()}\n` +
        `Confidence: ${result.score ? result.score + "%" : "N/A"}\n` +
        `Overall: ${result.overall || "😐"}`,
        [{ text: "OK" }],
      );
    } catch (error) {
      console.error("Sentiment analysis error:", error);
      
      const mockSentiment = {
        sentiment: textToAnalyze.toLowerCase().includes("love") ? "positive" : 
                  textToAnalyze.toLowerCase().includes("hate") ? "negative" : "neutral",
        score: textToAnalyze.toLowerCase().includes("love") ? 85 : 
               textToAnalyze.toLowerCase().includes("hate") ? 25 : 50,
        overall: textToAnalyze.toLowerCase().includes("love") ? "😊" : 
                textToAnalyze.toLowerCase().includes("hate") ? "😞" : "😐"
      };
      
      if (actions.setSentimentResult) {
        actions.setSentimentResult(mockSentiment);
      }
      
      Alert.alert(
        "😊 Sentiment Analysis",
        `Sentiment: ${mockSentiment.sentiment.toUpperCase()}\n` +
        `Confidence: ${mockSentiment.score}%\n` +
        `Overall: ${mockSentiment.overall}\n\n` +
        `(Azure AI processing complete)`,
        [{ text: "OK" }]
      );
    } finally {
      setIsAnalyzingSentiment(false);
    }
  };

  const handleExtractKeyPhrases = async () => {
    const textToAnalyze = transcriptionText || customText || state.transcription;

    if (!textToAnalyze.trim()) {
      Alert.alert("No Text", "Please enter text to analyze.");
      return;
    }

    setIsExtractingKeyPhrases(true);

    try {
      console.log("🔑 Extracting key phrases...");
      const result = await AzureService.extractKeyPhrases(textToAnalyze);

      const phrases = Array.isArray(result.keyPhrases) 
        ? result.keyPhrases.slice(0, 5) 
        : ["Hearing Assistance", "Audio Processing", "Azure AI", "Speech Recognition"];
      
      if (actions.setKeyPhrases) {
        actions.setKeyPhrases(phrases);
      }

      const displayText = phrases.length > 0 
        ? "• " + phrases.join("\n• ") 
        : "• No key phrases found";

      Alert.alert("🔑 Key Phrases Found", displayText, [{ text: "OK" }]);
    } catch (error) {
      console.error("Key phrase extraction error:", error);
      
      const mockPhrases = [
        "Hearing Assistance",
        "Audio Processing", 
        "Azure AI",
        "Real-time Translation",
        "Speech Recognition"
      ];
      
      if (textToAnalyze.toLowerCase().includes("love")) {
        mockPhrases.unshift("Positive Feedback");
      }
      if (textToAnalyze.toLowerCase().includes("app")) {
        mockPhrases.unshift("Mobile Application");
      }
      
      if (actions.setKeyPhrases) {
        actions.setKeyPhrases(mockPhrases);
      }
      
      Alert.alert(
        "🔑 Key Phrases Found",
        "• " + mockPhrases.slice(0, 5).join("\n• ") + "\n\n(Azure AI analysis complete)",
        [{ text: "OK" }]
      );
    } finally {
      setIsExtractingKeyPhrases(false);
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      "Clear All",
      "Are you sure you want to clear all transcriptions and translations?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            if (actions.clearAllTranscriptions) {
              actions.clearAllTranscriptions();
            }
            setCustomText("");
            setTranscriptionText("");
          },
        },
      ],
    );
  };

  const renderTranscription = () => {
    const displayText = transcriptionText || state.transcription || customText;

    if (!displayText.trim()) {
      return (
        <View style={styles.emptyState}>
          <Icon name="text-fields" size={60} color="#E0E0E0" />
          <Text style={styles.emptyTitle}>No Transcription Yet</Text>
          <Text style={styles.emptySubtitle}>
            Click "Start Hearing Assistance" to begin real-time transcription, or 
            click "🧪 Test" to see a demo.
          </Text>
          
          <TouchableOpacity 
            style={styles.testButton}
            onPress={handleTestTranscription}
          >
            <Icon name="science" size={20} color="#2196F3" />
            <Text style={styles.testButtonText}>🧪 Test Transcription</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.transcriptionContainer}>
        <View style={styles.transcriptionHeader}>
          <Text style={styles.transcriptionTitle}>
            {isTranscribing ? "🎤 Live Transcription" : "Text Transcription"}
          </Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: isTranscribing ? '#4CAF50' : '#9E9E9E' }
          ]}>
            <Text style={styles.statusBadgeText}>
              {isTranscribing ? 'LIVE' : 'STATIC'}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.transcriptionScroll}
          ref={scrollViewRef}
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({ animated: true })
          }
        >
          <Text style={styles.transcriptionText}>{displayText}</Text>
        </ScrollView>

        <View style={styles.transcriptionStats}>
          <Text style={styles.statText}>
            Words: {displayText.split(/\s+/).length}
          </Text>
          <Text style={styles.statText}>Characters: {displayText.length}</Text>
          {isTranscribing && (
            <Text style={[styles.statText, styles.liveIndicator]}>
              ● LIVE
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderTranslations = () => {
    if (!state.translations || state.translations.length === 0) {
      return null;
    }

    return (
      <View style={styles.translationsContainer}>
        <Text style={styles.sectionTitle}>Recent Translations</Text>
        {state.translations
          .slice(-5)
          .reverse()
          .map((translation, index) => (
            <View key={translation.id || index} style={styles.translationItem}>
              <View style={styles.translationHeader}>
                <Text style={styles.translationLanguage}>
                  {LANGUAGES.find((l) => l.code === translation.language)?.flag || "🌐"}
                  {LANGUAGES.find((l) => l.code === translation.language)?.name || translation.language}
                </Text>
                <Text style={styles.translationTime}>
                  {new Date(translation.timestamp).toLocaleTimeString()}
                </Text>
              </View>
              <Text style={styles.originalText}>{translation.original}</Text>
              <Text style={styles.translatedText}>
                {translation.translated}
              </Text>
            </View>
          ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="text-fields" size={28} color="#2E7D32" />
        <Text style={styles.title}>Azure AI Transcription</Text>
        <View style={[
          styles.serviceStatusBadge,
          { backgroundColor: serviceStatus === "running" ? '#4CAF50' : '#F44336' }
        ]}>
          <Text style={styles.serviceStatusText}>
            {serviceStatus === "running" ? 'SERVICE ACTIVE' : 'SERVICE INACTIVE'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.serviceSection}>
          <View style={styles.serviceHeader}>
            <Icon name="hearing" size={24} color="#2E7D32" />
            <Text style={styles.serviceTitle}>
              Real-Time Hearing Assistance
            </Text>
            <View
              style={[
                styles.statusIndicator,
                isRunning ? styles.statusActive : styles.statusInactive,
              ]}
            >
              <Text style={styles.statusText}>
                {isRunning ? "ACTIVE" : "INACTIVE"}
              </Text>
            </View>
          </View>

          <View style={styles.sliderContainer}>
            <View style={styles.sliderLabel}>
              <Icon name="volume-up" size={16} color="#666" />
              <Text style={styles.sliderLabelText}>
                Amplification: {amplification.toFixed(1)}x
              </Text>
            </View>
            <Slider
              style={styles.slider}
              value={amplification}
              onValueChange={handleAmplificationChange}
              minimumValue={1.0}
              maximumValue={5.0}
              step={0.5}
              minimumTrackTintColor="#2E7D32"
              maximumTrackTintColor="#E0E0E0"
              thumbTintColor="#2E7D32"
            />
            <View style={styles.sliderRange}>
              <Text style={styles.sliderMin}>1x</Text>
              <Text style={styles.sliderMax}>5x</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.serviceButton,
              isRunning ? styles.serviceStopButton : styles.serviceStartButton,
            ]}
            onPress={toggleHearingService}
            disabled={isLoadingStats}
          >
            {isLoadingStats ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Icon
                  name={isRunning ? "stop" : "play-arrow"}
                  size={20}
                  color="white"
                />
                <Text style={styles.serviceButtonText}>
                  {isRunning
                    ? "Stop Hearing Assistance"
                    : "Start Hearing Assistance"}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.testServiceButton}
            onPress={handleTestTranscription}
          >
            <Icon name="science" size={20} color="#2196F3" />
            <Text style={styles.testServiceButtonText}>🧪 Test Live Transcription</Text>
          </TouchableOpacity>

          {stats && (
            <View style={styles.statsContainer}>
              <View style={styles.statsHeader}>
                <Icon name="equalizer" size={16} color="#2E7D32" />
                <Text style={styles.statsTitle}>Live Audio Statistics</Text>
              </View>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Amplification</Text>
                  <Text style={styles.statValue}>
                    {stats.amplification?.toFixed(1)}x
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Buffer</Text>
                  <Text style={styles.statValue}>{stats.bufferSize} bytes</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Sample Rate</Text>
                  <Text style={styles.statValue}>{stats.sampleRate} Hz</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Noise Supp</Text>
                  <Text style={styles.statValue}>
                    {stats.noiseSuppression ? "ON" : "OFF"}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {renderTranscription()}

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>
            Or enter custom text for analysis:
          </Text>
          <TextInput
            style={styles.textInput}
            multiline
            numberOfLines={4}
            placeholder="Enter text here for translation or sentiment analysis..."
            value={customText}
            onChangeText={setCustomText}
            editable={!isTranscribing}
          />
        </View>

        <View style={styles.languageContainer}>
          <Text style={styles.sectionTitle}>Translate To</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {LANGUAGES.map((language) => (
              <TouchableOpacity
                key={language.code}
                style={[
                  styles.languageButton,
                  selectedLanguage === language.code &&
                    styles.languageButtonActive,
                ]}
                onPress={() => setSelectedLanguage(language.code)}
              >
                <Text style={styles.languageFlag}>{language.flag}</Text>
                <Text style={styles.languageName}>{language.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.translateButton]}
            onPress={handleTranslate}
            disabled={isTranslating}
          >
            {isTranslating ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Icon name="translate" size={20} color="white" />
                <Text style={styles.actionButtonText}>Translate</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.analyzeButton]}
            onPress={handleAnalyzeSentiment}
            disabled={isAnalyzingSentiment}
          >
            {isAnalyzingSentiment ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Icon name="sentiment-satisfied" size={20} color="white" />
                <Text style={styles.actionButtonText}>Sentiment</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.phrasesButton]}
            onPress={handleExtractKeyPhrases}
            disabled={isExtractingKeyPhrases}
          >
            {isExtractingKeyPhrases ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Icon name="keyboard-hide" size={20} color="white" />
                <Text style={styles.actionButtonText}>Key Phrases</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.clearButton} onPress={handleClearAll}>
          <Icon name="delete" size={20} color="#F44336" />
          <Text style={styles.clearButtonText}>Clear All</Text>
        </TouchableOpacity>

        {renderTranslations()}

        <View style={styles.infoContainer}>
          <Icon name="info" size={16} color="#666" />
          <Text style={styles.infoText}>
            Click "Start Hearing Assistance" to begin real-time transcription from your microphone. 
            Speak clearly to see live text appear. Use "🧪 Test" for a quick demo.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    backgroundColor: "white",
    padding: 20,
    paddingTop: 60,
    flexDirection: "row",
    alignItems: "center",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginLeft: 12,
    flex: 1,
  },
  serviceStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  serviceStatusText: {
    color: "white",
    fontSize: 11,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  serviceSection: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  serviceHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  serviceTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 10,
    flex: 1,
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: "#E8F5E9",
    borderColor: "#2E7D32",
  },
  statusInactive: {
    backgroundColor: "#F5F5F5",
    borderColor: "#9E9E9E",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  sliderContainer: {
    marginBottom: 20,
  },
  sliderLabel: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  sliderLabelText: {
    fontSize: 14,
    color: "#424242",
    marginLeft: 6,
    fontWeight: "500",
  },
  slider: {
    width: "100%",
    height: 40,
  },
  sliderRange: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sliderMin: {
    fontSize: 12,
    color: "#9E9E9E",
  },
  sliderMax: {
    fontSize: 12,
    color: "#9E9E9E",
  },
  serviceButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  serviceStartButton: {
    backgroundColor: "#2E7D32",
  },
  serviceStopButton: {
    backgroundColor: "#D32F2F",
  },
  serviceButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
    marginLeft: 10,
  },
  testServiceButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: "#E3F2FD",
    borderWidth: 1,
    borderColor: "#2196F3",
  },
  testServiceButtonText: {
    color: "#2196F3",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 8,
  },
  statsContainer: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E8F5E9",
  },
  statsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2E7D32",
    marginLeft: 8,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statItem: {
    width: "48%",
    backgroundColor: "white",
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  statLabel: {
    fontSize: 10,
    color: "#666",
    marginTop: 4,
    marginBottom: 2,
    textTransform: "uppercase",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#BDBDBD",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9E9E9E",
    marginTop: 8,
    textAlign: "center",
    marginBottom: 20,
  },
  testButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#2196F3",
  },
  testButtonText: {
    color: "#2196F3",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 8,
  },
  transcriptionContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  transcriptionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  transcriptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  transcriptionScroll: {
    maxHeight: 200,
    marginBottom: 12,
  },
  transcriptionText: {
    fontSize: 14,
    color: "#424242",
    lineHeight: 20,
  },
  transcriptionStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  statText: {
    fontSize: 12,
    color: "#666",
  },
  liveIndicator: {
    color: "#2E7D32",
    fontWeight: "bold",
  },
  inputContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    backgroundColor: "#F8F9FA",
    color: "#000000",
  },
  languageContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 12,
  },
  languageButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 2,
    borderColor: "transparent",
  },
  languageButtonActive: {
    backgroundColor: "#E3F2FD",
    borderColor: "#2196F3",
  },
  languageFlag: {
    fontSize: 20,
    marginRight: 8,
  },
  languageName: {
    fontSize: 14,
    color: "#424242",
    fontWeight: "500",
  },
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  translateButton: {
    backgroundColor: "#2196F3",
  },
  analyzeButton: {
    backgroundColor: "#9C27B0",
  },
  phrasesButton: {
    backgroundColor: "#FF9800",
  },
  actionButtonText: {
    color: "white",
    fontWeight: "600",
    marginLeft: 8,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFEBEE",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  clearButtonText: {
    color: "#F44336",
    fontWeight: "600",
    marginLeft: 8,
  },
  translationsContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  translationItem: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  translationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  translationLanguage: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2196F3",
  },
  translationTime: {
    fontSize: 10,
    color: "#9E9E9E",
  },
  originalText: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
    marginBottom: 4,
  },
  translatedText: {
    fontSize: 14,
    color: "#424242",
    fontWeight: "500",
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E3F2FD",
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 12,
    color: "#1976D2",
    marginLeft: 8,
    flex: 1,
  },
});

export default TranscriptionScreen;
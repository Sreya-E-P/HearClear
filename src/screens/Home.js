import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Text,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Switch,
  DeviceEventEmitter,
  Linking
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Icon from "react-native-vector-icons/MaterialIcons";

// Context
import { useAppContext } from "../context/AppContext";

// Services
import BackgroundService from "../services/BackgroundService";
import { NativeModules } from "react-native";

const HearClearNative = NativeModules.HearClearNative || {};

const HomeScreen = ({ navigation }) => {
  const { state, actions } = useAppContext();

  const [audioLevel, setAudioLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [serviceStatus, setServiceStatus] = useState("stopped");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [processingStats, setProcessingStats] = useState({
    latency: "0ms",
    quality: "High",
    batteryUsage: "Low"
  });

  useEffect(() => {
    // Check service status on mount
    checkServiceStatus();
    
    // Setup service status listener
    const subscription = DeviceEventEmitter.addListener(
      'backgroundService:serviceStarted',
      (data) => {
        console.log("Service started event received:", data);
        setServiceStatus("running");
        actions.startService();
      }
    );
    
    const stopSubscription = DeviceEventEmitter.addListener(
      'backgroundService:serviceStopped',
      (data) => {
        console.log("Service stopped event received:", data);
        setServiceStatus("stopped");
        actions.stopService();
      }
    );
    
    // Audio level simulation
    let interval;
    if (state.isRunning) {
      interval = setInterval(() => {
        const baseLevel = 20 + Math.random() * 30;
        const amplifiedLevel = Math.min(100, baseLevel * (state.amplification / 2));
        setAudioLevel(Math.round(amplifiedLevel));
        
        // Update processing stats when running
        setProcessingStats({
          latency: `${Math.floor(Math.random() * 20) + 10}ms`,
          quality: state.amplification > 3 ? "Premium" : "High",
          batteryUsage: state.amplification > 4 ? "Medium" : "Low"
        });
      }, 300);
    } else {
      setAudioLevel(0);
      setProcessingStats({
        latency: "0ms",
        quality: "High",
        batteryUsage: "Low"
      });
    }
    
    return () => {
      if (interval) clearInterval(interval);
      subscription?.remove();
      stopSubscription?.remove();
    };
  }, [state.isRunning, state.amplification]);

  const checkServiceStatus = async () => {
    try {
      if (HearClearNative.isServiceRunning) {
        const isRunning = await HearClearNative.isServiceRunning();
        console.log("🔍 Service running check:", isRunning);
        // Update context if different
        if (isRunning !== state.isRunning) {
          if (isRunning) {
            actions.startService();
            setServiceStatus("running");
          } else {
            actions.stopService();
            setServiceStatus("stopped");
          }
        }
      }
    } catch (error) {
      console.log("Service check error:", error.message);
    }
  };

  // Handle amplification change with REAL volume increase
  const handleAmplificationChange = async (value) => {
    console.log('📈 Setting amplification to:', value);
    
    // Update context state
    actions.setAmplification(value);
    
    // Send to native module for REAL volume increase
    try {
      if (HearClearNative.setAmplification) {
        // Convert 1-5x to gain multiplier (5x = 500% volume)
        await HearClearNative.setAmplification(value);
        console.log('✅ Native amplification set to:', value + 'x');
      } else if (HearClearNative.updateAudioSettings) {
        // Fallback to updateAudioSettings
        await HearClearNative.updateAudioSettings(value, state.noiseReduction, true);
        console.log('✅ Audio settings updated via updateAudioSettings');
      } else {
        console.warn('⚠️ setAmplification not available in native module');
      }
      
      // Update background service if running
      if (state.isRunning && BackgroundService.updateSettings) {
        await BackgroundService.updateSettings({ amplification: value });
      }
    } catch (error) {
      console.error('Failed to set amplification:', error);
      Alert.alert("Error", "Failed to adjust volume. Please try again.");
    }
  };

  // Set to MAXIMUM 5x
  const setMaxAmplification = async () => {
    console.log('🔊 Setting to MAXIMUM (5x)');
    
    // Update context
    actions.setAmplification(5);
    
    // Send to native
    try {
      if (HearClearNative.setAmplification) {
        await HearClearNative.setAmplification(5.0);
        console.log('✅ Volume set to MAXIMUM (5x)');
      } else if (HearClearNative.updateAudioSettings) {
        await HearClearNative.updateAudioSettings(5.0, state.noiseReduction, true);
      }
      
      // Update background service
      if (state.isRunning && BackgroundService.updateSettings) {
        await BackgroundService.updateSettings({ amplification: 5 });
      }
      
      Alert.alert(
        "🔊 Maximum Volume",
        "Amplification set to 5x (500% volume).",
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error('Failed to set max amplification:', error);
      Alert.alert("Error", "Failed to set maximum amplification. Please try again.");
    }
  };

  // Handle noise reduction toggle
  const handleNoiseReductionToggle = async (value) => {
    console.log('🔇 Noise reduction:', value ? 'ON' : 'OFF');
    
    actions.setNoiseReduction(value);
    
    try {
      if (HearClearNative.setNoiseReduction) {
        await HearClearNative.setNoiseReduction(value);
      } else if (HearClearNative.updateAudioSettings) {
        await HearClearNative.updateAudioSettings(state.amplification, value, true);
      }
      
      if (state.isRunning && BackgroundService.updateSettings) {
        await BackgroundService.updateSettings({ noiseReduction: value });
      }
    } catch (error) {
      console.error('Failed to set noise reduction:', error);
      Alert.alert("Error", "Failed to update noise reduction settings.");
    }
  };

  // Start service with proper settings - FIXED VERSION
  const handleStartService = async () => {
    setIsLoading(true);
    try {
      if (!state.bluetoothConnected) {
        Alert.alert(
          "Connect Headset",
          "Please connect a Bluetooth headset first.\n\nGo to Settings > Bluetooth and connect your hearing aid or headset.",
          [{ text: "OK" }]
        );
        setIsLoading(false);
        return;
      }

      const options = {
        amplification: state.amplification,
        noiseReduction: state.noiseReduction,
        enableTranscription: true,
        enableTranslation: false,
        targetLanguage: 'es',
        voiceBoost: true,
        professionalMode: true
      };
      
      console.log("🚀 Starting service with options:", options);
      
      // Start Bluetooth SCO first
      try {
        if (HearClearNative.startBluetoothSco) {
          await HearClearNative.startBluetoothSco();
          console.log("✅ Bluetooth SCO started");
        }
      } catch (btError) {
        console.warn("Bluetooth SCO start warning:", btError.message);
      }
      
      // ✅ FIXED: Start native service with correct 7 parameters
      if (HearClearNative.startHearingAssistance) {
        console.log("🤖 Starting native service...");
        await HearClearNative.startHearingAssistance(
          state.amplification,      // 1: double amplification
          state.noiseReduction,     // 2: boolean noiseReduction
          true,                     // 3: boolean voiceBoost
          true,                     // 4: boolean enableTranscription
          false,                    // 5: boolean enableTranslation
          'es',                     // 6: String targetLanguage
          true                      // 7: boolean professionalMode
        );
        console.log("✅ Native service started");
      }
      
      // Start the background service
      const success = await BackgroundService.startService(options);
      
      if (success) {
        setServiceStatus("running");
        actions.startService();
        
        // Check if service is actually running
        setTimeout(async () => {
          try {
            const isActuallyRunning = await BackgroundService.isServiceRunning();
            console.log("✅ Service confirmed running:", isActuallyRunning);
          } catch (checkError) {
            console.log("Service check after start:", checkError.message);
          }
        }, 1000);
        
        Alert.alert(
          "🎧 HearClear Started",
          `Hearing assistance is now active!\n\n• Amplification: ${state.amplification}x\n• Noise reduction: ${state.noiseReduction ? 'ON' : 'OFF'}\n• Bluetooth: Connected\n• Processing: Real-time`,
          [{ text: "OK" }]
        );
      } else {
        throw new Error("Failed to start service - returned false");
      }
    } catch (error) {
      console.error("Start service error:", error);
      Alert.alert(
        "Start Failed", 
        error.message || "Could not start service. Please check:\n\n1. Bluetooth is connected\n2. Microphone permission is granted\n3. App has background permissions",
        [{ text: "OK" }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Stop service - FIXED VERSION
  const handleStopService = async () => {
    setIsLoading(true);
    try {
      // ✅ FIXED: Stop native service first
      if (HearClearNative.stopHearingAssistance) {
        await HearClearNative.stopHearingAssistance();
        console.log("✅ Native service stopped");
      }
      
      // Stop Bluetooth SCO
      try {
        if (HearClearNative.stopBluetoothSco) {
          await HearClearNative.stopBluetoothSco();
          console.log("✅ Bluetooth SCO stopped");
        }
      } catch (btError) {
        console.warn("Bluetooth SCO stop warning:", btError.message);
      }
      
      const success = await BackgroundService.stopService();
      
      if (success) {
        setServiceStatus("stopped");
        actions.stopService();
        setAudioLevel(0);
        
        Alert.alert(
          "🛑 HearClear Stopped",
          "Hearing assistance has been stopped.\n\nAudio processing and transcription have ended.",
          [{ text: "OK" }]
        );
      } else {
        throw new Error("Failed to stop service - returned false");
      }
    } catch (error) {
      console.error("Stop service error:", error);
      Alert.alert(
        "Stop Failed", 
        "Could not stop service. Please try again or force stop the app.",
        [{ text: "OK" }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Navigate to Transcription screen
  const handleTranscriptionPress = () => {
    navigation.navigate("Transcription");
  };

  // Navigate to Settings screen
  const handleSettingsPress = () => {
    navigation.navigate("Settings");
  };

  // Get service status color
  const getStatusColor = () => {
    switch(serviceStatus) {
      case "running": return "#4CAF50";
      case "starting": return "#FF9800";
      case "stopping": return "#FF9800";
      case "stopped": return "#F44336";
      default: return "#757575";
    }
  };

  // Get connection status text
  const getConnectionStatus = () => {
    if (!state.bluetoothConnected) return "Disconnected";
    if (state.bluetoothDevice?.type === "BLUETOOTH_SCO") return "Connected (SCO)";
    if (state.bluetoothDevice?.type === "BLUETOOTH_A2DP") return "Connected (A2DP)";
    if (state.bluetoothDevice?.type === "WIRED_HEADSET") return "Connected (Wired)";
    return "Connected";
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#2E7D32" barStyle="light-content" />
      
      {/* Header with gradient background */}
      <LinearGradient
        colors={['#2E7D32', '#388E3C', '#43A047']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.headerContent}>
          <Icon name="hearing" size={36} color="white" />
          <Text style={styles.headerTitle}>HearClear</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor() }
          ]}>
            <Text style={styles.statusBadgeText}>
              {serviceStatus.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.headerSubtitle}>Professional Hearing Assistance</Text>
      </LinearGradient>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* System Status Card */}
        <LinearGradient
          colors={['#FFFFFF', '#F8F9FA']}
          style={styles.card}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.cardHeader}>
            <Icon name="dashboard" size={28} color="#2E7D32" />
            <Text style={styles.cardTitle}>System Status</Text>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={checkServiceStatus}
            >
              <Icon name="refresh" size={20} color="#2196F3" />
            </TouchableOpacity>
          </View>
          
          {/* Processing Status */}
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { backgroundColor: serviceStatus === "running" ? "#E8F5E9" : "#F5F5F5" }]}>
              <Icon 
                name={serviceStatus === "running" ? "play-circle-filled" : "pause-circle-filled"} 
                size={28} 
                color={serviceStatus === "running" ? "#4CAF50" : "#F44336"} 
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusLabel}>Processing Status</Text>
              <Text style={[
                styles.statusValue,
                { color: serviceStatus === "running" ? "#4CAF50" : "#F44336" }
              ]}>
                {serviceStatus === "running" ? "Active & Processing" : "Inactive"}
              </Text>
              {serviceStatus === "running" && (
                <Text style={styles.statusDetail}>
                  Real-time audio enhancement active
                </Text>
              )}
            </View>
          </View>
          
          {/* Bluetooth Status */}
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { backgroundColor: state.bluetoothConnected ? "#E8F5E9" : "#F5F5F5" }]}>
              <Icon 
                name={state.bluetoothConnected ? "bluetooth-connected" : "bluetooth-disabled"} 
                size={28} 
                color={state.bluetoothConnected ? "#4CAF50" : "#F44336"} 
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusLabel}>Bluetooth Connection</Text>
              <Text style={[
                styles.statusValue,
                { color: state.bluetoothConnected ? "#4CAF50" : "#F44336" }
              ]}>
                {getConnectionStatus()}
              </Text>
              <Text style={styles.statusDetail}>
                {state.bluetoothDevice?.name || "No device connected"}
              </Text>
            </View>
          </View>
          
          {/* Audio Level Meter */}
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { 
              backgroundColor: audioLevel > 70 ? "#FFEBEE" : audioLevel > 40 ? "#FFF3E0" : "#E8F5E9" 
            }]}>
              <Icon 
                name="graphic-eq" 
                size={28} 
                color={audioLevel > 70 ? "#F44336" : audioLevel > 40 ? "#FF9800" : "#4CAF50"} 
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusLabel}>Audio Input Level</Text>
              <Text style={[
                styles.statusValue,
                { color: audioLevel > 70 ? "#F44336" : audioLevel > 40 ? "#FF9800" : "#4CAF50" }
              ]}>
                {audioLevel}% {audioLevel > 70 ? "🔴" : audioLevel > 40 ? "🟡" : "🟢"}
              </Text>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBar}>
                  <View style={[
                    styles.progressFill,
                    { 
                      width: `${audioLevel}%`,
                      backgroundColor: audioLevel > 70 ? "#F44336" : audioLevel > 40 ? "#FF9800" : "#4CAF50"
                    }
                  ]} />
                </View>
                <View style={styles.progressLabels}>
                  <Text style={styles.progressLabel}>0%</Text>
                  <Text style={styles.progressLabel}>50%</Text>
                  <Text style={styles.progressLabel}>100%</Text>
                </View>
              </View>
            </View>
          </View>
          
          {/* Processing Statistics */}
          {serviceStatus === "running" && (
            <View style={styles.statsContainer}>
              <Text style={styles.statsTitle}>Processing Statistics</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Icon name="speed" size={20} color="#2196F3" />
                  <Text style={styles.statLabel}>Latency</Text>
                  <Text style={styles.statValue}>{processingStats.latency}</Text>
                </View>
                <View style={styles.statItem}>
                  <Icon name="quality" size={20} color="#4CAF50" />
                  <Text style={styles.statLabel}>Quality</Text>
                  <Text style={styles.statValue}>{processingStats.quality}</Text>
                </View>
                <View style={styles.statItem}>
                  <Icon name="battery-full" size={20} color="#FF9800" />
                  <Text style={styles.statLabel}>Battery</Text>
                  <Text style={styles.statValue}>{processingStats.batteryUsage}</Text>
                </View>
              </View>
            </View>
          )}
        </LinearGradient>
        
        {/* Volume Control Card */}
        <LinearGradient
          colors={['#FFFFFF', '#F8F9FA']}
          style={styles.card}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.cardHeader}>
            <Icon name="volume-up" size={28} color="#2E7D32" />
            <Text style={styles.cardTitle}>Volume Boost Control</Text>
            <Text style={styles.amplificationValue}>
              {state.amplification.toFixed(1)}x
              <Text style={styles.amplificationPercent}>
                ({Math.round(state.amplification * 100)}%)
              </Text>
            </Text>
          </View>
          
          <Text style={styles.sliderLabel}>
            Adjust volume amplification level (1x to 5x)
          </Text>
          
          {/* Preset Buttons */}
          <View style={styles.presetButtons}>
            {[1, 2, 3, 4, 5].map((value) => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.presetButton,
                  state.amplification === value && styles.presetButtonActive
                ]}
                onPress={() => handleAmplificationChange(value)}
              >
                <Icon 
                  name="volume-up" 
                  size={16} 
                  color={state.amplification === value ? "#2E7D32" : "#666"} 
                />
                <Text style={[
                  styles.presetButtonText,
                  state.amplification === value && styles.presetButtonTextActive
                ]}>
                  {value}x
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {/* Visual Amplification Indicator */}
          <View style={styles.amplificationIndicator}>
            <View style={styles.indicatorLabels}>
              <Text style={styles.indicatorLabel}>Min</Text>
              <Text style={styles.indicatorLabel}>Current</Text>
              <Text style={styles.indicatorLabel}>Max</Text>
            </View>
            <View style={styles.indicatorBar}>
              <View style={styles.indicatorBackground} />
              <View style={[
                styles.indicatorFill,
                { width: `${(state.amplification - 1) / 4 * 100}%` }
              ]} />
              <View style={[
                styles.indicatorThumb,
                { left: `${(state.amplification - 1) / 4 * 100}%` }
              ]}>
                <Text style={styles.indicatorThumbText}>{state.amplification.toFixed(1)}x</Text>
              </View>
            </View>
          </View>
          
          {/* MAX Button */}
          <TouchableOpacity
            style={[
              styles.maxButton,
              state.amplification === 5 && styles.maxButtonActive
            ]}
            onPress={setMaxAmplification}
            disabled={state.amplification === 5}
          >
            <LinearGradient
              colors={state.amplification === 5 ? ['#4CAF50', '#2E7D32'] : ['#FF5722', '#F44336']}
              style={styles.maxButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Icon name="volume-up" size={24} color="white" />
              <Text style={styles.maxButtonText}>
                {state.amplification === 5 ? "AT MAXIMUM (5x)" : "SET TO MAXIMUM (5x)"}
              </Text>
              {state.amplification === 5 && (
                <Icon name="check-circle" size={20} color="white" />
              )}
            </LinearGradient>
          </TouchableOpacity>
          
          {/* Warning for high amplification */}
          {state.amplification >= 4 && (
            <View style={styles.warningBox}>
              <Icon name="warning" size={20} color="#FF5722" />
              <View style={styles.warningContent}>
                <Text style={styles.warningTitle}>High Amplification Active</Text>
                <Text style={styles.warningText}>
                  ⚠️ Volume is set to {state.amplification}x. This may cause distortion at high volumes. 
                  Consider reducing to 3x for clearer speech.
                </Text>
              </View>
            </View>
          )}
          
          {/* Recommended Settings */}
          <View style={styles.recommendedBox}>
            <Icon name="lightbulb" size={16} color="#FFB300" />
            <Text style={styles.recommendedText}>
              <Text style={styles.recommendedBold}>Recommended:</Text> 2-3x for conversation, 4-5x for TV/movies
            </Text>
          </View>
        </LinearGradient>
        
        {/* Audio Processing Card */}
        <LinearGradient
          colors={['#FFFFFF', '#F8F9FA']}
          style={styles.card}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.cardHeader}>
            <Icon name="settings-input-component" size={28} color="#2E7D32" />
            <Text style={styles.cardTitle}>Audio Processing Features</Text>
          </View>
          
          {/* Noise Reduction Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <LinearGradient
                colors={state.noiseReduction ? ['#4CAF50', '#2E7D32'] : ['#9E9E9E', '#757575']}
                style={styles.toggleIconContainer}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Icon name="noise-control-off" size={24} color="white" />
              </LinearGradient>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>Advanced Noise Cancellation</Text>
                <Text style={styles.toggleDescription}>
                  Reduces background noise for clearer speech
                </Text>
              </View>
            </View>
            <Switch
              value={state.noiseReduction}
              onValueChange={handleNoiseReductionToggle}
              trackColor={{ false: '#767577', true: '#81C784' }}
              thumbColor={state.noiseReduction ? '#4CAF50' : '#f4f3f4'}
              ios_backgroundColor="#3e3e3e"
              disabled={isLoading}
              style={styles.toggleSwitch}
            />
          </View>
          
          {/* Voice Boost Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <LinearGradient
                colors={['#2196F3', '#1976D2']}
                style={styles.toggleIconContainer}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Icon name="record-voice-over" size={24} color="white" />
              </LinearGradient>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>Voice Boost (Always On)</Text>
                <Text style={styles.toggleDescription}>
                  Enhances speech frequencies for better clarity
                </Text>
              </View>
            </View>
            <View style={styles.toggleBadge}>
              <Text style={styles.toggleBadgeText}>ALWAYS ON</Text>
            </View>
          </View>
          
          {/* Audio Quality Info */}
          <View style={styles.qualityInfo}>
            <Icon name="info" size={16} color="#2196F3" />
            <Text style={styles.qualityText}>
              Professional 44.1kHz audio processing • Stereo enhancement • Real-time processing
            </Text>
          </View>
        </LinearGradient>
        
        {/* Main Control Buttons */}
        <View style={styles.controlSection}>
          <Text style={styles.controlSectionTitle}>Service Controls</Text>
          
          <View style={styles.controlButtons}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                styles.startButton,
                (!state.bluetoothConnected || state.isRunning) && styles.disabledButton
              ]}
              onPress={handleStartService}
              disabled={!state.bluetoothConnected || state.isRunning || isLoading}
            >
              <LinearGradient
                colors={(!state.bluetoothConnected || state.isRunning) ? ['#BDBDBD', '#9E9E9E'] : ['#4CAF50', '#2E7D32']}
                style={styles.controlButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Icon name="play-arrow" size={28} color="white" />
                    <View style={styles.controlButtonContent}>
                      <Text style={styles.controlButtonText}>Start Processing</Text>
                      <Text style={styles.controlButtonSubtext}>
                        Begin real-time hearing assistance
                      </Text>
                    </View>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.controlButton,
                styles.stopButton,
                !state.isRunning && styles.disabledButton
              ]}
              onPress={handleStopService}
              disabled={!state.isRunning || isLoading}
            >
              <LinearGradient
                colors={!state.isRunning ? ['#BDBDBD', '#9E9E9E'] : ['#F44336', '#D32F2F']}
                style={styles.controlButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <Icon name="stop" size={28} color="white" />
                    <View style={styles.controlButtonContent}>
                      <Text style={styles.controlButtonText}>Stop Processing</Text>
                      <Text style={styles.controlButtonSubtext}>
                        End hearing assistance service
                      </Text>
                    </View>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
          
          {!state.bluetoothConnected && (
            <View style={styles.bluetoothWarning}>
              <Icon name="bluetooth-disabled" size={20} color="#F44336" />
              <Text style={styles.bluetoothWarningText}>
                Bluetooth headset required to start processing
              </Text>
            </View>
          )}
        </View>
        
        {/* Navigation Buttons */}
        <View style={styles.navSection}>
          <Text style={styles.navSectionTitle}>Features & Settings</Text>
          
          <View style={styles.navButtons}>
            <TouchableOpacity 
              style={styles.navButton}
              onPress={handleTranscriptionPress}
            >
              <LinearGradient
                colors={['#2196F3', '#1976D2']}
                style={styles.navButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Icon name="text-fields" size={24} color="white" />
                <View style={styles.navButtonContent}>
                  <Text style={styles.navButtonText}>Live Transcription</Text>
                  <Text style={styles.navButtonSubtext}>Real-time speech to text</Text>
                </View>
                <Icon name="chevron-right" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.navButton}
              onPress={handleSettingsPress}
            >
              <LinearGradient
                colors={['#757575', '#616161']}
                style={styles.navButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Icon name="settings" size={24} color="white" />
                <View style={styles.navButtonContent}>
                  <Text style={styles.navButtonText}>Settings</Text>
                  <Text style={styles.navButtonSubtext}>App configuration & preferences</Text>
                </View>
                <Icon name="chevron-right" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Info Box */}
        <View style={styles.infoSection}>
          <LinearGradient
            colors={['#E3F2FD', '#BBDEFB']}
            style={styles.infoBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Icon name="info" size={24} color="#1976D2" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                {state.isRunning 
                  ? `✅ Hearing Assistance Active` 
                  : 'Ready to Start'}
              </Text>
              <Text style={styles.infoText}>
                {state.isRunning 
                  ? `Processing audio at ${state.amplification}x amplification${state.noiseReduction ? ' with noise cancellation' : ''}. Live transcription is ${serviceStatus === "running" ? 'active' : 'inactive'}.` 
                  : 'Connect a Bluetooth headset, adjust your preferred settings, and press "Start Processing" to begin real-time hearing assistance.'}
              </Text>
              
              {state.isRunning && (
                <View style={styles.activeStatus}>
                  <View style={styles.statusDot} />
                  <Text style={styles.activeStatusText}>
                    Service running • {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </Text>
                </View>
              )}
            </View>
          </LinearGradient>
        </View>
        
        {/* Quick Actions Footer */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.footerButton}
            onPress={() => navigation.navigate("Help")}
          >
            <Icon name="help" size={18} color="#666" />
            <Text style={styles.footerButtonText}>Help</Text>
          </TouchableOpacity>
          
          <View style={styles.footerDivider} />
          
          <TouchableOpacity 
            style={styles.footerButton}
            onPress={() => navigation.navigate("About")}
          >
            <Icon name="info" size={18} color="#666" />
            <Text style={styles.footerButtonText}>About</Text>
          </TouchableOpacity>
          
          <View style={styles.footerDivider} />
          
          <TouchableOpacity 
            style={styles.footerButton}
            onPress={() => Linking.openURL('mailto:support@hearclear.com')}
          >
            <Icon name="email" size={18} color="#666" />
            <Text style={styles.footerButtonText}>Support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      {/* Floating Action Button for Quick Start */}
      {!state.isRunning && state.bluetoothConnected && (
        <TouchableOpacity
          style={styles.fab}
          onPress={handleStartService}
          disabled={isLoading}
        >
          <LinearGradient
            colors={['#4CAF50', '#2E7D32']}
            style={styles.fabGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Icon name="play-arrow" size={28} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 12,
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 48,
    fontStyle: 'italic',
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginLeft: 12,
    flex: 1,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  amplificationValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  amplificationPercent: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  statusIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  statusInfo: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  statusValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusDetail: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  progressBarContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#F0F0F0',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 10,
    color: '#999',
  },
  statsContainer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8F5E9',
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  sliderLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  presetButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  presetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 60,
    justifyContent: 'center',
  },
  presetButtonActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  presetButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    marginLeft: 6,
  },
  presetButtonTextActive: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  amplificationIndicator: {
    marginBottom: 24,
  },
  indicatorLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  indicatorLabel: {
    fontSize: 12,
    color: '#666',
  },
  indicatorBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    position: 'relative',
  },
  indicatorBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  indicatorFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  indicatorThumb: {
    position: 'absolute',
    top: -12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicatorThumbText: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
  },
  maxButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  maxButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  maxButtonActive: {
    opacity: 0.9,
  },
  maxButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 12,
    marginRight: 8,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFCC80',
  },
  warningContent: {
    flex: 1,
    marginLeft: 12,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF5722',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 12,
    color: '#FF5722',
    lineHeight: 16,
  },
  recommendedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDE7',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFECB3',
  },
  recommendedText: {
    fontSize: 12,
    color: '#FF8F00',
    marginLeft: 8,
    flex: 1,
  },
  recommendedBold: {
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  toggleText: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  toggleDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 16,
  },
  toggleSwitch: {
    transform: [{ scaleX: 1.2 }, { scaleY: 1.2 }],
  },
  toggleBadge: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  toggleBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  qualityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  qualityText: {
    fontSize: 12,
    color: '#1976D2',
    marginLeft: 8,
    flex: 1,
  },
  controlSection: {
    marginBottom: 20,
  },
  controlSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  controlButtons: {
    gap: 12,
  },
  controlButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  controlButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  controlButtonContent: {
    flex: 1,
    marginLeft: 16,
  },
  controlButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 4,
  },
  controlButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
  bluetoothWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  bluetoothWarningText: {
    fontSize: 12,
    color: '#F44336',
    marginLeft: 8,
    fontWeight: '500',
  },
  navSection: {
    marginBottom: 20,
  },
  navSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  navButtons: {
    gap: 12,
  },
  navButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  navButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  navButtonContent: {
    flex: 1,
    marginLeft: 16,
  },
  navButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 2,
  },
  navButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
  },
  infoSection: {
    marginBottom: 20,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
    borderRadius: 16,
  },
  infoContent: {
    flex: 1,
    marginLeft: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
    marginBottom: 12,
  },
  activeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    padding: 8,
    borderRadius: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 8,
  },
  activeStatusText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  footerButton: {
    alignItems: 'center',
    flex: 1,
  },
  footerButtonText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  footerDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E0E0E0',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
  },
  fabGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default HomeScreen;
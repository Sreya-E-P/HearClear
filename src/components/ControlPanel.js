import React from "react";
// 1. Remove Slider from this line
import { View, Text, StyleSheet, TouchableOpacity } from "react-native"; 
// 2. Add this new line for the Slider
import Slider from "@react-native-community/slider"; 
import Icon from "react-native-vector-icons/MaterialIcons";
import { APP_CONSTANTS } from "../utils/constants";
import { NativeModules } from "react-native";

// ✅ Import the native module
const HearClearNative = NativeModules.HearClearNative || {};

const ControlPanel = ({
  isProcessing,
  onStart,
  onStop,
  amplification,
  onAmplificationChange,
  noiseReduction,
  onNoiseReductionChange,
  isConnected,
}) => {
  const handleStart = () => {
    if (!isConnected) {
      return;
    }
    onStart();
  };

  // ✅ FIXED: Updated to sync with native module in real-time
  const handleAmplificationChange = async (value) => {
    const validatedValue = Math.max(
      APP_CONSTANTS.AUDIO.MIN_AMPLIFICATION,
      Math.min(APP_CONSTANTS.AUDIO.MAX_AMPLIFICATION, value),
    );
    
    // Update local UI state
    onAmplificationChange(validatedValue);
    
    // ✅ FIX: Sync with native module in real-time
    if (isProcessing && HearClearNative && HearClearNative.updateAmplification) {
      try {
        await HearClearNative.updateAmplification(validatedValue);
        console.log("Amplification updated in native module:", validatedValue + "x");
      } catch (error) {
        console.warn("Failed to update native amplification:", error);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="control-camera" size={20} color="#1a1a1a" />
        <Text style={styles.title}>Audio Controls</Text>
      </View>

      {/* Main Control Button */}
      <TouchableOpacity
        style={[
          styles.mainButton,
          !isConnected && styles.mainButtonDisabled,
          isProcessing && styles.mainButtonActive,
        ]}
        onPress={isProcessing ? onStop : handleStart}
        disabled={!isConnected}
      >
        <View style={styles.buttonContent}>
          <View
            style={[
              styles.buttonIconContainer,
              isProcessing ? styles.iconActive : styles.iconInactive,
            ]}
          >
            <Icon
              name={isProcessing ? "stop" : "play-arrow"}
              size={28}
              color={isProcessing ? "#F44336" : "#4CAF50"}
            />
          </View>
          <View style={styles.buttonText}>
            <Text style={styles.buttonTitle}>
              {isProcessing
                ? "Stop Hearing Assistance"
                : "Start Hearing Assistance"}
            </Text>
            <Text style={styles.buttonSubtitle}>
              {isProcessing
                ? "Tap to stop real-time audio processing"
                : isConnected
                  ? "Tap to start amplifying audio"
                  : "Connect a Bluetooth headset first"}
            </Text>
          </View>
        </View>

        {!isConnected && (
          <View style={styles.disabledOverlay}>
            <Icon name="bluetooth-disabled" size={16} color="#666" />
            <Text style={styles.disabledText}>Connect headset</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Amplification Control */}
      <View style={styles.controlSection}>
        <View style={styles.controlHeader}>
          <View style={styles.controlTitle}>
            <Icon name="volume-up" size={18} color="#2E7D32" />
            <Text style={styles.controlLabel}>Amplification</Text>
          </View>
          <Text style={styles.amplificationValue}>
            {amplification.toFixed(1)}x
          </Text>
        </View>

        <Slider
          style={styles.slider}
          minimumValue={APP_CONSTANTS.AUDIO.MIN_AMPLIFICATION}
          maximumValue={APP_CONSTANTS.AUDIO.MAX_AMPLIFICATION}
          step={APP_CONSTANTS.AUDIO.AMPLIFICATION_STEP}
          value={amplification}
          onValueChange={handleAmplificationChange}
          disabled={!isProcessing}
          minimumTrackTintColor="#4CAF50"
          maximumTrackTintColor="#E0E0E0"
          thumbTintColor={isProcessing ? "#4CAF50" : "#BDBDBD"}
        />

        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>1x</Text>
          <Text style={styles.sliderLabel}>2x</Text>
          <Text style={styles.sliderLabel}>3x</Text>
          <Text style={styles.sliderLabel}>4x</Text>
          <Text style={styles.sliderLabel}>5x</Text>
        </View>

        <Text style={styles.sliderDescription}>
          Adjust how much the audio is amplified. Higher values make sounds
          louder.
        </Text>
      </View>

      {/* Noise Reduction Control */}
      <View style={styles.controlSection}>
        <View style={styles.toggleContainer}>
          <View style={styles.toggleInfo}>
            <Icon name="noise-control-off" size={20} color="#2196F3" />
            <View style={styles.toggleText}>
              <Text style={styles.toggleLabel}>Noise Reduction</Text>
              <Text style={styles.toggleDescription}>
                Reduce background noise for clearer audio
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.toggleButton,
              noiseReduction && styles.toggleButtonActive,
              !isProcessing && styles.toggleButtonDisabled,
            ]}
            onPress={() => onNoiseReductionChange(!noiseReduction)}
            disabled={!isProcessing}
          >
            <View
              style={[
                styles.toggleKnob,
                noiseReduction && styles.toggleKnobActive,
              ]}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.noiseReductionInfo}>
          <Icon name="info" size={14} color="#666" />
          <Text style={styles.infoText}>
            {noiseReduction
              ? "Noise reduction is ON. Background sounds will be minimized."
              : "Noise reduction is OFF. All audio frequencies will be amplified."}
          </Text>
        </View>
      </View>

      {/* Processing Status */}
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <View style={styles.statusItem}>
            <View
              style={[
                styles.statusIndicator,
                isProcessing ? styles.statusActive : styles.statusInactive,
              ]}
            />
            <Text style={styles.statusText}>
              Processing: {isProcessing ? "ACTIVE" : "INACTIVE"}
            </Text>
          </View>
          <View style={styles.statusItem}>
            <Icon
              name={isConnected ? "bluetooth-connected" : "bluetooth-disabled"}
              size={16}
              color={isConnected ? "#4CAF50" : "#F44336"}
            />
            <Text style={styles.statusText}>
              Bluetooth: {isConnected ? "CONNECTED" : "DISCONNECTED"}
            </Text>
          </View>
        </View>

        {isProcessing && (
          <View style={styles.activeInfo}>
            <Icon name="notifications-active" size={14} color="#4CAF50" />
            <Text style={styles.activeInfoText}>
              HearClear is running in background. You can close the app.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
    margin: 16,
    marginTop: 0,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  mainButton: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#E0E0E0",
    position: "relative",
  },
  mainButtonActive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#4CAF50",
  },
  mainButtonDisabled: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  buttonIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  iconActive: {
    backgroundColor: "#E8F5E9",
  },
  iconInactive: {
    backgroundColor: "#F5F5F5",
  },
  buttonText: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  buttonSubtitle: {
    fontSize: 12,
    color: "#666",
    lineHeight: 16,
  },
  disabledOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,255,255,0.8)",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    borderRadius: 12,
  },
  disabledText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
    marginLeft: 8,
  },
  controlSection: {
    marginBottom: 20,
  },
  controlHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  controlTitle: {
    flexDirection: "row",
    alignItems: "center",
  },
  controlLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  amplificationValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  slider: {
    height: 40,
    marginBottom: 4,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sliderLabel: {
    fontSize: 12,
    color: "#666",
  },
  sliderDescription: {
    fontSize: 12,
    color: "#9E9E9E",
    fontStyle: "italic",
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  toggleInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toggleText: {
    marginLeft: 12,
    flex: 1,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  toggleDescription: {
    fontSize: 12,
    color: "#666",
  },
  toggleButton: {
    width: 51,
    height: 31,
    borderRadius: 15.5,
    backgroundColor: "#E0E0E0",
    padding: 2,
    justifyContent: "center",
  },
  toggleButtonActive: {
    backgroundColor: "#C8E6C9",
  },
  toggleButtonDisabled: {
    opacity: 0.5,
  },
  toggleKnob: {
    width: 27,
    height: 27,
    borderRadius: 13.5,
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
    transform: [{ translateX: 0 }],
  },
  toggleKnobActive: {
    transform: [{ translateX: 20 }],
    backgroundColor: "#4CAF50",
  },
  noiseReductionInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  statusContainer: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 16,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  statusItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusActive: {
    backgroundColor: "#4CAF50",
  },
  statusInactive: {
    backgroundColor: "#F44336",
  },
  statusText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  activeInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  activeInfoText: {
    fontSize: 12,
    color: "#2E7D32",
    marginLeft: 8,
    flex: 1,
  },
});

export default ControlPanel;
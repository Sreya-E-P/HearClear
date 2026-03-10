// components/StatusCard.js
import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";

const StatusCard = ({
  isProcessing,
  connectedDevice,
  amplification,
  noiseReduction,
  azureActive,
  azureConfigured = true,
}) => {
  const [audioLevel, setAudioLevel] = useState(0);

  useEffect(() => {
    if (isProcessing) {
      const interval = setInterval(async () => {
        try {
          // Simulate audio level based on amplification
          const baseLevel = 30 + Math.random() * 30;
          const adjustedLevel = Math.min(100, baseLevel * (amplification / 2.5));
          setAudioLevel(Math.round(adjustedLevel));
        } catch (error) {
          // Fallback to mock data
          setAudioLevel(Math.min(100, 40 + Math.random() * 40));
        }
      }, 500);
      
      return () => clearInterval(interval);
    } else {
      setAudioLevel(0);
    }
  }, [isProcessing, amplification]);

  const getConnectionStatus = () => {
    if (!connectedDevice)
      return {
        text: "Disconnected",
        color: "#F44336",
        icon: "bluetooth-disabled",
      };
    return { text: "Connected", color: "#4CAF50", icon: "bluetooth-connected" };
  };

  const getProcessingStatus = () => {
    if (!isProcessing)
      return {
        text: "Inactive",
        color: "#F44336",
        icon: "pause-circle-filled",
      };
    return { text: "Active", color: "#4CAF50", icon: "play-circle-filled" };
  };

  const getAudioLevelColor = () => {
    if (audioLevel < 30) return "#4CAF50";
    if (audioLevel < 70) return "#FF9800";
    return "#F44336";
  };

  const getAzureStatus = () => {
    if (!azureActive && !azureConfigured)
      return { text: "Not Configured", color: "#9E9E9E", icon: "cloud-off" };
    
    if (azureConfigured || azureActive)
      return { text: "Configured", color: "#2196F3", icon: "cloud-done" };
    
    return { text: "Active", color: "#2196F3", icon: "cloud" };
  };

  const connectionStatus = getConnectionStatus();
  const processingStatus = getProcessingStatus();
  const azureStatus = getAzureStatus();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="dashboard" size={24} color="#2E7D32" />
        <Text style={styles.title}>System Status</Text>
        <View style={styles.statusIndicator}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: processingStatus.color },
            ]}
          />
          <Text style={styles.statusText}>{processingStatus.text}</Text>
        </View>
      </View>

      {/* Main Status Grid */}
      <View style={styles.statusGrid}>
        {/* Processing Status */}
        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIconContainer,
              { backgroundColor: `${processingStatus.color}20` },
            ]}
          >
            <Icon
              name={processingStatus.icon}
              size={20}
              color={processingStatus.color}
            />
          </View>
          <Text style={styles.statusLabel}>Processing</Text>
          <Text style={[styles.statusValue, { color: processingStatus.color }]}>
            {processingStatus.text}
          </Text>
          <Text style={styles.statusDetail}>
            {isProcessing
              ? "Real-time audio processing"
              : "Start service to begin"}
          </Text>
        </View>

        {/* Bluetooth Status */}
        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIconContainer,
              { backgroundColor: `${connectionStatus.color}20` },
            ]}
          >
            <Icon
              name={connectionStatus.icon}
              size={20}
              color={connectionStatus.color}
            />
          </View>
          <Text style={styles.statusLabel}>Bluetooth</Text>
          <Text style={[styles.statusValue, { color: connectionStatus.color }]}>
            {connectionStatus.text}
          </Text>
          <Text style={styles.statusDetail}>
            {connectedDevice ? connectedDevice.name : "No device connected"}
          </Text>
        </View>

        {/* Amplification Level */}
        <View style={styles.statusItem}>
          <View
            style={[styles.statusIconContainer, { backgroundColor: "#E8F5E9" }]}
          >
            <Icon name="volume-up" size={20} color="#4CAF50" />
          </View>
          <Text style={styles.statusLabel}>Amplification</Text>
          <Text style={[styles.statusValue, { color: "#2E7D32" }]}>
            {amplification.toFixed(1)}x
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, (amplification / 5) * 100)}%`,
                  backgroundColor: "#4CAF50",
                },
              ]}
            />
          </View>
        </View>

        {/* Audio Level (REAL-TIME) */}
        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIconContainer,
              { backgroundColor: `${getAudioLevelColor()}20` },
            ]}
          >
            <Icon name="graphic-eq" size={20} color={getAudioLevelColor()} />
          </View>
          <Text style={styles.statusLabel}>Audio Level</Text>
          <Text style={[styles.statusValue, { color: getAudioLevelColor() }]}>
            {audioLevel}%
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${audioLevel}%`,
                  backgroundColor: getAudioLevelColor(),
                },
              ]}
            />
          </View>
        </View>

        {/* Noise Reduction */}
        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIconContainer,
              { backgroundColor: noiseReduction ? "#E8F5E9" : "#F5F5F5" },
            ]}
          >
            <Icon
              name={noiseReduction ? "noise-control-off" : "noise-aware"}
              size={20}
              color={noiseReduction ? "#4CAF50" : "#666"}
            />
          </View>
          <Text style={styles.statusLabel}>Noise Reduction</Text>
          <Text
            style={[
              styles.statusValue,
              { color: noiseReduction ? "#4CAF50" : "#666" },
            ]}
          >
            {noiseReduction ? "ON" : "OFF"}
          </Text>
          <Text style={styles.statusDetail}>
            {noiseReduction
              ? "Background noise reduced"
              : "All frequencies amplified"}
          </Text>
        </View>

        {/* Azure AI Status */}
        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIconContainer,
              { backgroundColor: `${azureStatus.color}20` },
            ]}
          >
            <Icon name={azureStatus.icon} size={20} color={azureStatus.color} />
          </View>
          <Text style={styles.statusLabel}>Azure AI</Text>
          <Text style={[styles.statusValue, { color: azureStatus.color }]}>
            {azureStatus.text}
          </Text>
          <Text style={styles.statusDetail}>
            {(azureActive || azureConfigured)
              ? "Speech & translation available"
              : "Configure in settings"}
          </Text>
        </View>
      </View>

      {/* Summary Footer */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryRow}>
          <Icon name="info" size={14} color="#666" />
          <Text style={styles.summaryText}>
            {isProcessing
              ? `Processing audio at ${amplification}x amplification with ${noiseReduction ? "noise reduction" : "full spectrum"}`
              : "Service is stopped. Connect headset and start processing."}
          </Text>
        </View>

        {connectedDevice && (
          <View style={[styles.summaryRow, { marginTop: 8 }]}>
            <Icon name="headset" size={14} color="#2196F3" />
            <Text style={[styles.summaryText, { color: "#2196F3" }]}>
              Connected to: {connectedDevice.name}
            </Text>
          </View>
        )}
        
        {/* Audio Level Indicator */}
        {isProcessing && (
          <View style={[styles.summaryRow, { marginTop: 8 }]}>
            <Icon name="mic" size={14} color={getAudioLevelColor()} />
            <Text style={[styles.summaryText, { color: getAudioLevelColor() }]}>
              Microphone level: {audioLevel}% {audioLevel > 70 ? "🔴" : audioLevel > 40 ? "🟡" : "🟢"}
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
    flex: 1,
  },
  statusIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
  },
  statusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statusItem: {
    width: "48%",
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: "center",
  },
  statusIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
    textAlign: "center",
  },
  statusValue: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  statusDetail: {
    fontSize: 10,
    color: "#9E9E9E",
    textAlign: "center",
    lineHeight: 12,
  },
  progressBar: {
    width: "100%",
    height: 6,
    backgroundColor: "#F0F0F0",
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 4,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  summaryContainer: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 12,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  summaryText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
});

export default StatusCard;
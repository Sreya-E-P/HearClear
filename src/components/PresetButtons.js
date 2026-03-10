import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { ENVIRONMENT_PRESETS } from "../utils/constants";

const PresetButtons = ({
  amplification,
  onAmplificationChange,
  isProcessing,
}) => {
  // Use a fallback empty array to prevent crashes if constants are undefined
  const presets = ENVIRONMENT_PRESETS || [];

  const handlePresetSelect = (preset) => {
    if (onAmplificationChange) {
      onAmplificationChange(preset.amplification);
    }
  };

  const isPresetActive = (presetAmplification) => {
    // Ensure amplification is treated as a number
    return Math.abs((amplification || 0) - presetAmplification) < 0.1;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="settings" size={20} color="#1a1a1a" />
        <Text style={styles.title}>Environment Presets</Text>
      </View>

      <Text style={styles.subtitle}>
        Quickly adapt to different listening environments
      </Text>

      <View style={styles.presetsGrid}>
        {presets.map((preset) => (
          <TouchableOpacity
            key={preset.id}
            style={[
              styles.presetButton,
              isPresetActive(preset.amplification) && styles.presetButtonActive,
              !isProcessing && styles.presetButtonDisabled,
            ]}
            onPress={() => handlePresetSelect(preset)}
            disabled={!isProcessing}
          >
            <View
              style={[
                styles.presetIconContainer,
                { backgroundColor: (preset.color || "#4CAF50") + "20" },
              ]}
            >
              <Icon name={preset.icon || "mic"} size={20} color={preset.color || "#4CAF50"} />
            </View>

            <Text style={styles.presetName}>{preset.name}</Text>
            <Text style={styles.presetAmplification}>
              {preset.amplification}x
            </Text>

            <View style={styles.presetDetails}>
              <View style={styles.detailItem}>
                <Icon name="volume-up" size={10} color="#666" />
                <Text style={styles.detailText}>
                  Gain: {preset.amplification}x
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Icon
                  name={
                    preset.noiseReduction ? "check-circle" : "remove-circle"
                  }
                  size={10}
                  color={preset.noiseReduction ? "#4CAF50" : "#666"}
                />
                <Text style={styles.detailText}>
                  Noise Red: {preset.noiseReduction ? "ON" : "OFF"}
                </Text>
              </View>
            </View>

            {isPresetActive(preset.amplification) && (
              <View style={styles.activeIndicator}>
                <Icon name="check" size={14} color="white" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {!isProcessing && (
        <View style={styles.disabledInfo}>
          <Icon name="info" size={14} color="#FF9800" />
          <Text style={styles.disabledText}>
            Start hearing assistance to use environment presets
          </Text>
        </View>
      )}

      <View style={styles.tipContainer}>
        <Icon name="lightbulb" size={16} color="#FFC107" />
        <Text style={styles.tipText}>
          Tip: Use "Quiet Room" for home and "Restaurant" for noisy environments
        </Text>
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
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 12,
    color: "#666",
    marginBottom: 20,
  },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  presetButton: {
    width: "48%",
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "transparent",
    position: "relative",
  },
  presetButtonActive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#4CAF50",
    borderWidth: 2,
    shadowColor: "#4CAF50",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  presetButtonDisabled: {
    opacity: 0.7,
  },
  presetIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  presetName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  presetAmplification: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },
  presetDetails: {
    marginTop: 8,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  detailText: {
    fontSize: 10,
    color: "#666",
    marginLeft: 4,
  },
  activeIndicator: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "#4CAF50",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  disabledInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF3E0",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  disabledText: {
    fontSize: 12,
    color: "#E65100",
    marginLeft: 8,
    flex: 1,
  },
  tipContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFDE7",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#FFC107",
  },
  tipText: {
    fontSize: 12,
    color: "#FF8F00",
    marginLeft: 8,
    flex: 1,
  },
});

export default PresetButtons;
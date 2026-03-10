import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Slider from "@react-native-community/slider";

const SettingsPanel = ({
  isProcessing,
  // ✅ SIMPLIFIED PROPS - NO DISPATCH
  onVoiceBoostChange,
  onNoiseReductionChange,
  onAmplificationChange,
}) => {
  const [expandedSection, setExpandedSection] = useState(null);
  // ✅ LOCAL STATE ONLY - NO REDUX
  const [voiceBoost, setVoiceBoost] = useState(true);
  const [noiseReduction, setNoiseReduction] = useState(true);
  const [amplification, setAmplification] = useState(2.5);
  const [maxAmplification, setMaxAmplification] = useState(5.0);
  const [audioQuality, setAudioQuality] = useState("high");
  const [autoStart, setAutoStart] = useState(false);
  const [backgroundMode, setBackgroundMode] = useState(true);
  const [saveHistory, setSaveHistory] = useState(true);
  const [cloudBackup, setCloudBackup] = useState(false);
  const [enableHaptics, setEnableHaptics] = useState(true);
  const [enableSounds, setEnableSounds] = useState(true);
  const [theme, setTheme] = useState("light");

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  // ✅ FIXED VOICE BOOST HANDLER - NO DISPATCH
  const handleVoiceBoost = (value) => {
    setVoiceBoost(value);
    console.log("🔊 Voice Boost:", value ? "ON" : "OFF");
    
    // Call parent callback if provided
    if (onVoiceBoostChange) {
      onVoiceBoostChange(value);
    }
    
    Alert.alert(
      "Voice Boost",
      value ? "Voice frequencies enhanced for better clarity" : "Voice boost disabled",
      [{ text: "OK" }]
    );
  };

  // ✅ FIXED NOISE REDUCTION HANDLER - NO DISPATCH
  const handleNoiseReduction = (value) => {
    setNoiseReduction(value);
    console.log("🔕 Noise Reduction:", value ? "ON" : "OFF");
    
    // Call parent callback if provided
    if (onNoiseReductionChange) {
      onNoiseReductionChange(value);
    }
    
    Alert.alert(
      "Noise Reduction",
      value ? "Background noise filtering enabled" : "All frequencies amplified",
      [{ text: "OK" }]
    );
  };

  // ✅ FIXED AMPLIFICATION HANDLER - NO DISPATCH
  const handleAmplificationChange = (value) => {
    setAmplification(value);
    console.log("📈 Amplification:", value.toFixed(1) + "x");
    
    // Call parent callback if provided
    if (onAmplificationChange) {
      onAmplificationChange(value);
    }
  };

  const handleSave = () => {
    Alert.alert("Settings Saved", "Your audio settings have been updated.");
  };

  const handleReset = () => {
    Alert.alert(
      "Reset Settings",
      "Reset to default settings?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          onPress: () => {
            setVoiceBoost(true);
            setNoiseReduction(true);
            setAmplification(2.5);
            setMaxAmplification(5.0);
            setAudioQuality("high");
            Alert.alert("Reset Complete", "Settings restored to defaults.");
          }
        }
      ]
    );
  };

  const renderAudioSettings = () => (
    <View style={styles.settingGroup}>
      <Text style={styles.settingTitle}>Audio Quality</Text>

      <View style={styles.qualityOptions}>
        {["low", "medium", "high"].map((quality) => (
          <TouchableOpacity
            key={quality}
            style={[
              styles.qualityOption,
              audioQuality === quality && styles.qualityOptionActive,
            ]}
            onPress={() => setAudioQuality(quality)}
          >
            <Text
              style={[
                styles.qualityText,
                audioQuality === quality && styles.qualityTextActive,
              ]}
            >
              {quality.charAt(0).toUpperCase() + quality.slice(1)}
            </Text>
            <Text style={styles.qualityDescription}>
              {quality === "low" && "Fastest, lower quality"}
              {quality === "medium" && "Balanced performance"}
              {quality === "high" && "Best quality, more battery"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="volume-up" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Amplification</Text>
            <Text style={styles.settingDescription}>
              Current: {amplification.toFixed(1)}x
            </Text>
          </View>
        </View>
        <Text style={styles.settingValue}>
          {amplification.toFixed(1)}x
        </Text>
      </View>

      <Slider
        style={styles.slider}
        minimumValue={1.0}
        maximumValue={maxAmplification}
        step={0.5}
        value={amplification}
        onValueChange={handleAmplificationChange}
        minimumTrackTintColor="#4CAF50"
        maximumTrackTintColor="#E0E0E0"
        thumbTintColor="#4CAF50"
      />

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="noise-aware" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Noise Reduction</Text>
            <Text style={styles.settingDescription}>
              Filter background noise
            </Text>
          </View>
        </View>
        <Switch
          value={noiseReduction}
          onValueChange={handleNoiseReduction}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={noiseReduction ? "#4CAF50" : "#f4f3f4"}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="record-voice-over" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Voice Boost</Text>
            <Text style={styles.settingDescription}>
              Enhance voice frequencies
            </Text>
          </View>
        </View>
        <Switch
          value={voiceBoost}
          onValueChange={handleVoiceBoost}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={voiceBoost ? "#4CAF50" : "#f4f3f4"}
        />
      </View>
    </View>
  );

  const renderProcessingSettings = () => (
    <View style={styles.settingGroup}>
      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="play-circle-outline" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Auto-start</Text>
            <Text style={styles.settingDescription}>
              Start processing when app opens
            </Text>
          </View>
        </View>
        <Switch
          value={autoStart}
          onValueChange={setAutoStart}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={autoStart ? "#4CAF50" : "#f4f3f4"}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="background" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Background Mode</Text>
            <Text style={styles.settingDescription}>
              Continue when app is closed
            </Text>
          </View>
        </View>
        <Switch
          value={backgroundMode}
          onValueChange={setBackgroundMode}
          disabled={isProcessing}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={backgroundMode ? "#4CAF50" : "#f4f3f4"}
        />
      </View>
    </View>
  );

  const renderDataSettings = () => (
    <View style={styles.settingGroup}>
      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="history" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Save History</Text>
            <Text style={styles.settingDescription}>
              Store transcription history
            </Text>
          </View>
        </View>
        <Switch
          value={saveHistory}
          onValueChange={setSaveHistory}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={saveHistory ? "#4CAF50" : "#f4f3f4"}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="cloud-upload" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Cloud Backup</Text>
            <Text style={styles.settingDescription}>
              Sync settings to cloud
            </Text>
          </View>
        </View>
        <Switch
          value={cloudBackup}
          onValueChange={setCloudBackup}
          trackColor={{ false: "#767577", true: "#81C784" }}
          thumbColor={cloudBackup ? "#4CAF50" : "#f4f3f4"}
        />
      </View>
    </View>
  );

  const renderAppSettings = () => (
    <View style={styles.settingGroup}>
      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="vibration" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Haptic Feedback</Text>
            <Text style={styles.settingDescription}>Vibrate on actions</Text>
          </View>
        </View>
        <Switch
          value={enableHaptics}
          onValueChange={setEnableHaptics}
          trackColor={{ false: "#767577", true: "#FF9800" }}
          thumbColor={enableHaptics ? "#FF9800" : "#f4f3f4"}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="music-note" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Sound Effects</Text>
            <Text style={styles.settingDescription}>
              Play sounds on interactions
            </Text>
          </View>
        </View>
        <Switch
          value={enableSounds}
          onValueChange={setEnableSounds}
          trackColor={{ false: "#767577", true: "#2196F3" }}
          thumbColor={enableSounds ? "#2196F3" : "#f4f3f4"}
        />
      </View>

      <View style={styles.settingItem}>
        <View style={styles.settingInfo}>
          <Icon name="palette" size={20} color="#666" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>App Theme</Text>
            <Text style={styles.settingDescription}>
              {theme === "light" ? "Light" : "Dark"} mode
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.themeButton}
          onPress={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          <Icon
            name={theme === "light" ? "wb-sunny" : "nights-stay"}
            size={20}
            color="#666"
          />
          <Text style={styles.themeText}>
            {theme === "light" ? "Light" : "Dark"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="tune" size={24} color="#2196F3" />
        <Text style={styles.headerTitle}>Audio Settings</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Audio Settings */}
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection("audio")}
        >
          <View style={styles.sectionTitle}>
            <Icon name="equalizer" size={20} color="#4CAF50" />
            <Text style={styles.sectionTitleText}>Audio Processing</Text>
          </View>
          <Icon
            name={expandedSection === "audio" ? "expand-less" : "expand-more"}
            size={24}
            color="#666"
          />
        </TouchableOpacity>

        {expandedSection === "audio" && renderAudioSettings()}

        {/* Processing Settings */}
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection("processing")}
        >
          <View style={styles.sectionTitle}>
            <Icon name="settings" size={20} color="#2196F3" />
            <Text style={styles.sectionTitleText}>Processing Options</Text>
          </View>
          <Icon
            name={
              expandedSection === "processing" ? "expand-less" : "expand-more"
            }
            size={24}
            color="#666"
          />
        </TouchableOpacity>

        {expandedSection === "processing" && renderProcessingSettings()}

        {/* Data Settings */}
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection("data")}
        >
          <View style={styles.sectionTitle}>
            <Icon name="storage" size={20} color="#FF9800" />
            <Text style={styles.sectionTitleText}>Data & Storage</Text>
          </View>
          <Icon
            name={expandedSection === "data" ? "expand-less" : "expand-more"}
            size={24}
            color="#666"
          />
        </TouchableOpacity>

        {expandedSection === "data" && renderDataSettings()}

        {/* App Settings */}
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection("app")}
        >
          <View style={styles.sectionTitle}>
            <Icon name="smartphone" size={20} color="#9C27B0" />
            <Text style={styles.sectionTitleText}>App Preferences</Text>
          </View>
          <Icon
            name={expandedSection === "app" ? "expand-less" : "expand-more"}
            size={24}
            color="#666"
          />
        </TouchableOpacity>

        {expandedSection === "app" && renderAppSettings()}

        {/* Advanced Settings */}
        <View style={styles.advancedSection}>
          <Text style={styles.advancedTitle}>Advanced</Text>

          <TouchableOpacity style={styles.advancedButton} onPress={handleReset}>
            <Icon name="restore" size={20} color="#F44336" />
            <Text style={styles.advancedButtonText}>Reset All Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.advancedButton}>
            <Icon name="bug-report" size={20} color="#666" />
            <Text style={styles.advancedButtonText}>Diagnostics</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Icon name="save" size={20} color="white" />
        <Text style={styles.saveButtonText}>Save Settings</Text>
      </TouchableOpacity>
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
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  scrollView: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  sectionTitle: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  settingGroup: {
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  settingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f8f8f8",
  },
  settingInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 12,
    color: "#666",
  },
  settingValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4CAF50",
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  qualityOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  qualityOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
    marginHorizontal: 4,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  qualityOptionActive: {
    backgroundColor: "#E8F5E9",
    borderColor: "#4CAF50",
  },
  qualityText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 4,
  },
  qualityTextActive: {
    color: "#2E7D32",
  },
  qualityDescription: {
    fontSize: 10,
    color: "#9E9E9E",
    textAlign: "center",
  },
  slider: {
    height: 40,
    marginTop: 8,
  },
  themeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
  },
  themeText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  advancedSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  advancedTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  advancedButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f8f8f8",
  },
  advancedButtonText: {
    fontSize: 14,
    color: "#1a1a1a",
    marginLeft: 12,
    flex: 1,
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2196F3",
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
});

export default SettingsPanel;
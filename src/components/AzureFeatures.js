import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Switch,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { LANGUAGES } from "../utils/constants";

const AzureFeatures = ({
  isEnabled,
  enableTranscription,
  enableTranslation,
  targetLanguage,
  onTranscriptionToggle,
  onTranslationToggle,
  onLanguageChange,
  onAnalyzeSentiment,
  onExtractKeyPhrases, // ✅ ADD THIS PROP
}) => {
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showFeaturesModal, setShowFeaturesModal] = useState(false);

  const handleLanguageSelect = (languageCode) => {
    onLanguageChange(languageCode);
    setShowLanguageModal(false);
  };

  // ✅ ADD KEY PHRASE EXTRACTION HANDLER
  const handleKeyPhraseExtraction = () => {
    if (onExtractKeyPhrases) {
      onExtractKeyPhrases();
    } else {
      console.warn("Key phrase extraction callback not provided");
    }
  };

  const renderLanguageModal = () => (
    <Modal
      visible={showLanguageModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowLanguageModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Icon name="translate" size={24} color="#2196F3" />
            <Text style={styles.modalTitle}>Select Language</Text>
            <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {LANGUAGES.map((language) => (
              <TouchableOpacity
                key={language.code}
                style={[
                  styles.languageItem,
                  targetLanguage === language.code && styles.languageItemActive,
                ]}
                onPress={() => handleLanguageSelect(language.code)}
              >
                <Text style={styles.languageFlag}>{language.flag}</Text>
                <View style={styles.languageInfo}>
                  <Text style={styles.languageName}>{language.name}</Text>
                  <Text style={styles.languageCode}>{language.code}</Text>
                </View>
                {targetLanguage === language.code && (
                  <Icon name="check-circle" size={20} color="#4CAF50" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const renderFeaturesModal = () => (
    <Modal
      visible={showFeaturesModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowFeaturesModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Icon name="memory" size={24} color="#2196F3" />
            <Text style={styles.modalTitle}>Azure AI Features</Text>
            <TouchableOpacity onPress={() => setShowFeaturesModal(false)}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.featureSection}>
              <Text style={styles.sectionTitle}>Speech Services</Text>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: "#E3F2FD" }]}
                >
                  <Icon name="mic" size={20} color="#2196F3" />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureName}>
                    Real-time Speech-to-Text
                  </Text>
                  <Text style={styles.featureDescription}>
                    Convert spoken words to text with high accuracy
                  </Text>
                </View>
                <Switch
                  value={enableTranscription}
                  onValueChange={onTranscriptionToggle}
                  disabled={!isEnabled}
                  trackColor={{ false: "#767577", true: "#81C784" }}
                  thumbColor={enableTranscription ? "#4CAF50" : "#f4f3f4"}
                />
              </View>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: "#E8F5E9" }]}
                >
                  <Icon name="translate" size={20} color="#4CAF50" />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureName}>Real-time Translation</Text>
                  <Text style={styles.featureDescription}>
                    Translate speech to multiple languages instantly
                  </Text>
                </View>
                <Switch
                  value={enableTranslation}
                  onValueChange={onTranslationToggle}
                  disabled={!isEnabled}
                  trackColor={{ false: "#767577", true: "#81C784" }}
                  thumbColor={enableTranslation ? "#4CAF50" : "#f4f3f4"}
                />
              </View>
            </View>

            <View style={styles.featureSection}>
              <Text style={styles.sectionTitle}>Language Understanding</Text>

              <TouchableOpacity
                style={styles.featureItem}
                onPress={onAnalyzeSentiment}
                disabled={!isEnabled}
              >
                <View
                  style={[styles.featureIcon, { backgroundColor: "#F3E5F5" }]}
                >
                  <Icon name="sentiment-satisfied" size={20} color="#9C27B0" />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureName}>Sentiment Analysis</Text>
                  <Text style={styles.featureDescription}>
                    Detect emotional tone in conversations
                  </Text>
                </View>
                <Icon name="chevron-right" size={20} color={isEnabled ? "#666" : "#BDBDBD"} />
              </TouchableOpacity>

              {/* ✅ UPDATED: Make Key Phrase Extraction clickable */}
              <TouchableOpacity
                style={styles.featureItem}
                onPress={handleKeyPhraseExtraction}
                disabled={!isEnabled}
              >
                <View
                  style={[styles.featureIcon, { backgroundColor: "#FFF3E0" }]}
                >
                  <Icon name="key" size={20} color="#FF9800" />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureName}>Key Phrase Extraction</Text>
                  <Text style={styles.featureDescription}>
                    Identify important topics and phrases
                  </Text>
                </View>
                <Icon name="chevron-right" size={20} color={isEnabled ? "#666" : "#BDBDBD"} />
              </TouchableOpacity>

              <View style={styles.featureItem}>
                <View
                  style={[styles.featureIcon, { backgroundColor: "#E8F5E9" }]}
                >
                  <Icon name="language" size={20} color="#4CAF50" />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={styles.featureName}>Language Detection</Text>
                  <Text style={styles.featureDescription}>
                    Automatically detect spoken language
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.infoBox}>
              <Icon name="info" size={16} color="#2196F3" />
              <Text style={styles.infoText}>
                Azure AI features require an active Azure subscription and
                internet connection. Features work best with clear audio input.
              </Text>
            </View>

            {/* ✅ ADD QUICK ACTION BUTTONS */}
            <View style={styles.quickActions}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, !isEnabled && styles.disabledAction]}
                  onPress={onAnalyzeSentiment}
                  disabled={!isEnabled}
                >
                  <Icon name="sentiment-satisfied" size={16} color={isEnabled ? "#9C27B0" : "#BDBDBD"} />
                  <Text style={[styles.actionButtonText, !isEnabled && styles.disabledText]}>
                    Analyze Sentiment
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, !isEnabled && styles.disabledAction]}
                  onPress={handleKeyPhraseExtraction}
                  disabled={!isEnabled}
                >
                  <Icon name="key" size={16} color={isEnabled ? "#FF9800" : "#BDBDBD"} />
                  <Text style={[styles.actionButtonText, !isEnabled && styles.disabledText]}>
                    Extract Key Phrases
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  if (!isEnabled) {
    return (
      <View style={styles.container}>
        <View style={styles.disabledContainer}>
          <Icon name="cloud-off" size={40} color="#BDBDBD" />
          <Text style={styles.disabledTitle}>Azure AI Features</Text>
          <Text style={styles.disabledText}>
            Start hearing assistance to enable Azure AI features
          </Text>
        </View>
      </View>
    );
  }

  const selectedLanguage = LANGUAGES.find((l) => l.code === targetLanguage);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="memory" size={20} color="#2196F3" />
        <Text style={styles.title}>Azure AI Features</Text>
        <TouchableOpacity
          style={styles.moreButton}
          onPress={() => setShowFeaturesModal(true)}
        >
          <Text style={styles.moreButtonText}>More</Text>
          <Icon name="chevron-right" size={16} color="#2196F3" />
        </TouchableOpacity>
      </View>

      <View style={styles.featuresGrid}>
        {/* Transcription Feature */}
        <TouchableOpacity
          style={[
            styles.featureCard,
            !enableTranscription && styles.featureCardDisabled,
          ]}
          onPress={() => onTranscriptionToggle(!enableTranscription)}
        >
          <View style={styles.featureCardHeader}>
            <View
              style={[
                styles.featureIconSmall,
                {
                  backgroundColor: enableTranscription ? "#E3F2FD" : "#F5F5F5",
                },
              ]}
            >
              <Icon
                name="mic"
                size={16}
                color={enableTranscription ? "#2196F3" : "#666"}
              />
            </View>
            <Switch
              value={enableTranscription}
              onValueChange={onTranscriptionToggle}
              trackColor={{ false: "#767577", true: "#64B5F6" }}
              thumbColor={enableTranscription ? "#2196F3" : "#f4f3f4"}
              style={styles.featureSwitch}
            />
          </View>
          <Text style={styles.featureCardTitle}>Live Transcription</Text>
          <Text style={styles.featureCardDescription}>
            Real-time speech to text
          </Text>
          <View style={styles.featureStatus}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: enableTranscription ? "#4CAF50" : "#F44336",
                },
              ]}
            />
            <Text style={styles.statusText}>
              {enableTranscription ? "Active" : "Inactive"}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Translation Feature */}
        <TouchableOpacity
          style={[
            styles.featureCard,
            !enableTranslation && styles.featureCardDisabled,
          ]}
          onPress={() => setShowLanguageModal(true)}
        >
          <View style={styles.featureCardHeader}>
            <View
              style={[
                styles.featureIconSmall,
                { backgroundColor: enableTranslation ? "#E8F5E9" : "#F5F5F5" },
              ]}
            >
              <Icon
                name="translate"
                size={16}
                color={enableTranslation ? "#4CAF50" : "#666"}
              />
            </View>
            <Switch
              value={enableTranslation}
              onValueChange={onTranslationToggle}
              trackColor={{ false: "#767577", true: "#81C784" }}
              thumbColor={enableTranslation ? "#4CAF50" : "#f4f3f4"}
              style={styles.featureSwitch}
            />
          </View>
          <Text style={styles.featureCardTitle}>Translation</Text>
          <Text style={styles.featureCardDescription}>
            {selectedLanguage
              ? `To ${selectedLanguage.name}`
              : "Select language"}
          </Text>
          <View style={styles.featureStatus}>
            {selectedLanguage && (
              <Text style={styles.languageFlag}>{selectedLanguage.flag}</Text>
            )}
            <Text style={styles.statusText}>
              {enableTranslation
                ? selectedLanguage?.name || "Select"
                : "Inactive"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ✅ ADD QUICK ACCESS BUTTONS BELOW CARDS */}
      <View style={styles.quickAccess}>
        <TouchableOpacity
          style={[styles.quickButton, !isEnabled && styles.disabledButton]}
          onPress={onAnalyzeSentiment}
          disabled={!isEnabled}
        >
          <Icon name="sentiment-satisfied" size={16} color={isEnabled ? "#9C27B0" : "#BDBDBD"} />
          <Text style={[styles.quickButtonText, !isEnabled && styles.disabledText]}>
            Sentiment
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.quickButton, !isEnabled && styles.disabledButton]}
          onPress={handleKeyPhraseExtraction}
          disabled={!isEnabled}
        >
          <Icon name="key" size={16} color={isEnabled ? "#FF9800" : "#BDBDBD"} />
          <Text style={[styles.quickButtonText, !isEnabled && styles.disabledText]}>
            Key Phrases
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => setShowFeaturesModal(true)}
        >
          <Icon name="more-horiz" size={16} color="#2196F3" />
          <Text style={styles.quickButtonText}>More</Text>
        </TouchableOpacity>
      </View>

      {renderLanguageModal()}
      {renderFeaturesModal()}

      <View style={styles.infoContainer}>
        <Icon name="cloud" size={14} color="#2196F3" />
        <Text style={styles.infoText}>
          Powered by Azure Cognitive Services • Real-time AI processing
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // ... ALL YOUR EXISTING STYLES ...

  // ✅ ADD THESE NEW STYLES:
  quickAccess: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  quickButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
  },
  disabledButton: {
    backgroundColor: "#F0F0F0",
  },
  quickButtonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#666",
    marginLeft: 6,
  },
  disabledText: {
    color: "#BDBDBD",
  },
  quickActions: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
    marginHorizontal: 4,
  },
  disabledAction: {
    backgroundColor: "#F0F0F0",
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#666",
    marginLeft: 8,
  },
});

export default AzureFeatures;
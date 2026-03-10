import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { LANGUAGES } from "../utils/constants";

const TranscriptionPanel = ({
  transcription,
  translations,
  isTranscribing,
  isTranslating,
  targetLanguage,
  onLanguageChange,
  onTranslate,
  onAnalyzeSentiment,
  onExtractKeyPhrases,
  onClearAll,
  onSaveTranscription,
}) => {
  const [showTranslationHistory, setShowTranslationHistory] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const [textSelection, setTextSelection] = useState({ start: 0, end: 0 });
  const scrollViewRef = useRef();
  const textInputRef = useRef();

  useEffect(() => {
    if (transcription && scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [transcription]);

  const handleTextSelection = (event) => {
    const { selection } = event.nativeEvent;
    setTextSelection(selection);
    const selected = transcription.substring(selection.start, selection.end);
    setSelectedText(selected);
  };

  const handleQuickAction = (action) => {
    if (!selectedText.trim()) {
      Alert.alert("No Text Selected", "Please select some text first.");
      return;
    }

    switch (action) {
      case "translate":
        onTranslate(selectedText, targetLanguage);
        break;
      case "copy":
        Alert.alert("Copied", "Text copied to clipboard");
        break;
      case "share":
        Alert.alert("Share", "Sharing functionality would go here");
        break;
    }
  };

  const handleSave = () => {
    if (!transcription.trim()) {
      Alert.alert("No Transcription", "There is no text to save.");
      return;
    }

    onSaveTranscription(transcription);
    Alert.alert("Saved", "Transcription saved to history.");
  };

  const renderTranscriptionText = () => {
    if (!transcription) {
      return (
        <View style={styles.emptyState}>
          <Icon name="mic-none" size={50} color="#BDBDBD" />
          <Text style={styles.emptyTitle}>Ready to Listen</Text>
          <Text style={styles.emptySubtitle}>
            Transcriptions will appear here in high contrast.
          </Text>
        </View>
      );
    }

    const lines = transcription.split("\n").filter((line) => line.trim());

    return (
      <ScrollView
        ref={scrollViewRef}
        style={styles.transcriptionScroll}
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          ref={textInputRef}
          style={styles.transcriptionText}
          multiline
          scrollEnabled={false}
          value={transcription}
          onChangeText={() => {}}
          onSelectionChange={handleTextSelection}
          editable={false}
          selectable={true}
          selectionColor="#2196F3"
        />

        {selectedText.length > 0 && (
          <View style={styles.selectionToolbar}>
            <Text style={styles.selectionText}>
              Selected: {selectedText.length} chars
            </Text>
            <View style={styles.toolbarActions}>
              <TouchableOpacity
                style={styles.toolbarButton}
                onPress={() => handleQuickAction("copy")}
              >
                <Icon name="content-copy" size={18} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toolbarButton}
                onPress={() => handleQuickAction("translate")}
              >
                <Icon name="translate" size={18} color="#2196F3" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toolbarButton}
                onPress={() => handleQuickAction("share")}
              >
                <Icon name="share" size={18} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderTranslationHistory = () => {
    if (translations.length === 0) {
      return (
        <View style={styles.emptyHistory}>
          <Icon name="translate" size={30} color="#E0E0E0" />
          <Text style={styles.emptyHistoryText}>No translations yet</Text>
        </View>
      );
    }

    return translations
      .slice(-10)
      .reverse()
      .map((translation, index) => (
        <View key={translation.id || index} style={styles.translationItem}>
          <View style={styles.translationHeader}>
            <View style={styles.languageBadge}>
              <Text style={styles.languageFlag}>
                {LANGUAGES.find((l) => l.code === translation.language)?.flag}
              </Text>
              <Text style={styles.languageCode}>
                {translation.language.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.translationTime}>
              {new Date(translation.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>

          <View style={styles.translationContent}>
            <Text style={styles.originalText} numberOfLines={2}>
              {translation.original}
            </Text>
            <Text style={styles.translatedText}>{translation.translated}</Text>
          </View>

          {!translation.isFinal && (
            <View style={styles.processingIndicator}>
              <ActivityIndicator size="small" color="#2196F3" />
              <Text style={styles.processingText}>Processing...</Text>
            </View>
          )}
        </View>
      ));
  };

  const renderLanguageSelector = () => (
    <View style={styles.languageSelector}>
      <View style={styles.languageHeader}>
        <Text style={styles.languageTitle}>Translate to:</Text>
        <TouchableOpacity onPress={() => setShowLanguageSelector(false)}>
          <Icon name="close" size={20} color="#666" />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {LANGUAGES.map((language) => (
          <TouchableOpacity
            key={language.code}
            style={[
              styles.languageOption,
              targetLanguage === language.code && styles.languageOptionActive,
            ]}
            onPress={() => {
              onLanguageChange(language.code);
              setShowLanguageSelector(false);
            }}
          >
            <Text style={styles.languageOptionFlag}>{language.flag}</Text>
            <Text
              style={[
                styles.languageOptionName,
                targetLanguage === language.code &&
                  styles.languageOptionNameActive,
              ]}
            >
              {language.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Icon 
            name="bluetooth-audio" 
            size={20} 
            color={isTranscribing ? "#2196F3" : "#666"} 
          />
          <Text style={styles.title}>Audio Intelligence</Text>
          {(isTranscribing || isTranslating) && (
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>HEADSET ACTIVE</Text>
            </View>
          )}
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleSave}
            disabled={!transcription}
          >
            <Icon
              name="save"
              size={22}
              color={transcription ? "#4CAF50" : "#E0E0E0"}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={onClearAll}
            disabled={!transcription && translations.length === 0}
          >
            <Icon
              name="delete-forever"
              size={22}
              color={
                transcription || translations.length > 0 ? "#F44336" : "#BDBDBD"
              }
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Transcription Area */}
      <View style={styles.transcriptionContainer}>
        <View style={styles.transcriptionHeader}>
          <Text style={styles.sectionTitle}>
            {isTranscribing ? "Real-time Transcription" : "Transcription"}
          </Text>
          <View style={styles.stats}>
            <Text style={styles.statText}>
              {transcription ? transcription.split(/\s+/).length : 0} words
            </Text>
            <Text style={styles.statText}>
              {transcription ? transcription.length : 0} chars
            </Text>
          </View>
        </View>

        {renderTranscriptionText()}
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.translateButton,
            !transcription && styles.actionButtonDisabled,
          ]}
          onPress={() => setShowLanguageSelector(true)}
          disabled={!transcription}
        >
          <Icon name="translate" size={18} color="white" />
          <Text style={styles.actionButtonText}>
            Translate
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.analyzeButton,
            !transcription && styles.actionButtonDisabled,
          ]}
          onPress={onAnalyzeSentiment}
          disabled={!transcription}
        >
          <Icon name="psychology" size={18} color="white" />
          <Text style={styles.actionButtonText}>
            Sentiment
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.phrasesButton,
            !transcription && styles.actionButtonDisabled,
          ]}
          onPress={onExtractKeyPhrases}
          disabled={!transcription}
        >
          <Icon name="keyboard-hide" size={16} color="white" />
          <Text style={styles.actionButtonText}>
            Key Phrases
          </Text>
        </TouchableOpacity>
      </View>

      {/* Language Selector */}
      {showLanguageSelector && renderLanguageSelector()}

      {/* Translation History */}
      <TouchableOpacity
        style={styles.historyHeader}
        onPress={() => setShowTranslationHistory(!showTranslationHistory)}
      >
        <View style={styles.historyTitle}>
          <Icon name="history" size={18} color="#666" />
          <Text style={styles.historyTitleText}>
            Translation History ({translations.length})
          </Text>
        </View>
        <Icon
          name={showTranslationHistory ? "expand-less" : "expand-more"}
          size={20}
          color="#666"
        />
      </TouchableOpacity>

      {showTranslationHistory && (
        <ScrollView
          style={styles.historyContainer}
          showsVerticalScrollIndicator={false}
        >
          {renderTranslationHistory()}
        </ScrollView>
      )}

      {/* Status Bar */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <Text style={styles.statusText}>
            Mic: {isTranscribing ? "CONNECTED" : "DISCONNECTED"}
          </Text>
          <View
            style={[
              styles.statusIndicator,
              isTranscribing ? styles.statusActive : styles.statusInactive,
            ]}
          />
        </View>

        <View style={styles.statusDivider} />

        <View style={styles.statusItem}>
          <View
            style={[
              styles.statusIndicator,
              isTranslating ? styles.statusActive : styles.statusInactive,
            ]}
          />
          <Text style={styles.statusText}>
            Translating: {isTranslating ? "ON" : "OFF"}
          </Text>
        </View>

        <View style={styles.statusDivider} />

        <View style={styles.statusItem}>
          <Icon
            name="translate"
            size={14}
            color={targetLanguage ? "#2196F3" : "#BDBDBD"}
          />
          <Text style={styles.statusText}>
            {targetLanguage
              ? LANGUAGES.find((l) => l.code === targetLanguage)?.name
              : "No language"}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
    margin: 12,
    marginTop: 0,
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
    marginLeft: 8,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4CAF50",
    marginRight: 6,
  },
  liveText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  headerRight: {
    flexDirection: "row",
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  transcriptionContainer: {
    height: 220,
    backgroundColor: "#F0F2F5",
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  transcriptionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  stats: {
    flexDirection: "row",
  },
  statText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 12,
  },
  transcriptionScroll: {
    padding: 10,
  },
  transcriptionText: {
    fontSize: 18,
    color: "#000000",
    lineHeight: 26,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
  },
  emptyTitle: {
    fontSize: 16,
    color: "#BDBDBD",
    marginTop: 12,
    fontWeight: "500",
  },
  emptySubtitle: {
    fontSize: 12,
    color: "#9E9E9E",
    marginTop: 4,
    textAlign: "center",
  },
  selectionToolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  selectionText: {
    fontSize: 12,
    color: "#666",
  },
  toolbarActions: {
    flexDirection: "row",
  },
  toolbarButton: {
    padding: 8,
    marginLeft: 8,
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
    height: 45,
  },
  translateButton: {
    backgroundColor: "#2196F3",
  },
  analyzeButton: {
    backgroundColor: "#673AB7",
  },
  phrasesButton: {
    backgroundColor: "#FF9800",
  },
  actionButtonDisabled: {
    backgroundColor: "#BDBDBD",
  },
  actionButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 8,
  },
  languageSelector: {
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  languageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  languageTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  languageOption: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: "transparent",
  },
  languageOptionActive: {
    backgroundColor: "#E3F2FD",
    borderColor: "#2196F3",
  },
  languageOptionFlag: {
    fontSize: 20,
    marginBottom: 4,
  },
  languageOptionName: {
    fontSize: 12,
    color: "#666",
  },
  languageOptionNameActive: {
    color: "#2196F3",
    fontWeight: "600",
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    marginTop: 8,
  },
  historyTitle: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyTitleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  historyContainer: {
    maxHeight: 200,
  },
  emptyHistory: {
    alignItems: "center",
    padding: 20,
  },
  emptyHistoryText: {
    fontSize: 14,
    color: "#BDBDBD",
    marginTop: 8,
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
    marginBottom: 8,
  },
  languageBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  languageFlag: {
    fontSize: 16,
    marginRight: 6,
  },
  languageCode: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2196F3",
  },
  translationTime: {
    fontSize: 10,
    color: "#9E9E9E",
  },
  translationContent: {
    marginBottom: 8,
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
  processingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  processingText: {
    fontSize: 12,
    color: "#2196F3",
    marginLeft: 8,
  },
  statusBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    marginTop: 8,
  },
  statusItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },
  statusActive: {
    backgroundColor: "#4CAF50",
  },
  statusInactive: {
    backgroundColor: "#F44336",
  },
  statusText: {
    fontSize: 11,
    color: "#757575",
    fontWeight: "bold",
  },
  statusDivider: {
    width: 1,
    height: 16,
    backgroundColor: "#E0E0E0",
  },
});

export default TranscriptionPanel;
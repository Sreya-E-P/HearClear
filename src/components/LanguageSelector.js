import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { LANGUAGES } from "../utils/constants";

const LanguageSelector = ({
  selectedLanguage,
  onSelectLanguage,
  isVisible,
  onClose,
}) => {
  const handleLanguageSelect = (languageCode) => {
    onSelectLanguage(languageCode);
    onClose();
  };

  const renderLanguageItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.languageItem,
        selectedLanguage === item.code && styles.languageItemActive,
      ]}
      onPress={() => handleLanguageSelect(item.code)}
    >
      <Text style={styles.languageFlag}>{item.flag}</Text>
      <View style={styles.languageInfo}>
        <Text style={styles.languageName}>{item.name}</Text>
        <Text style={styles.languageNative}>{item.nativeName}</Text>
      </View>
      {selectedLanguage === item.code && (
        <Icon name="check-circle" size={20} color="#4CAF50" />
      )}
    </TouchableOpacity>
  );

  const selectedLang = LANGUAGES.find((l) => l.code === selectedLanguage);

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Icon name="translate" size={24} color="#2196F3" />
            <View style={styles.modalHeaderText}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <Text style={styles.modalSubtitle}>
                Choose target language for translation
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {selectedLang && (
            <View style={styles.currentLanguage}>
              <Text style={styles.currentLanguageLabel}>
                Currently Selected:
              </Text>
              <View style={styles.currentLanguageInfo}>
                <Text style={styles.currentLanguageFlag}>
                  {selectedLang.flag}
                </Text>
                <View>
                  <Text style={styles.currentLanguageName}>
                    {selectedLang.name}
                  </Text>
                  <Text style={styles.currentLanguageNative}>
                    {selectedLang.nativeName}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <FlatList
            data={LANGUAGES}
            renderItem={renderLanguageItem}
            keyExtractor={(item) => item.code}
            style={styles.languageList}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.doneButton} onPress={onClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a1a",
  },
  modalSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  currentLanguage: {
    backgroundColor: "#F5F5F5",
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
  },
  currentLanguageLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  currentLanguageInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  currentLanguageFlag: {
    fontSize: 32,
    marginRight: 12,
  },
  currentLanguageName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  currentLanguageNative: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  languageList: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  languageItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  languageItemActive: {
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    marginHorizontal: -8,
    paddingHorizontal: 8,
  },
  languageFlag: {
    fontSize: 24,
    width: 40,
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: 16,
    color: "#1a1a1a",
    marginBottom: 2,
  },
  languageNative: {
    fontSize: 14,
    color: "#666",
  },
  footer: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    marginRight: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  doneButton: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    backgroundColor: "#2196F3",
    borderRadius: 8,
    marginLeft: 8,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
});

export default LanguageSelector;

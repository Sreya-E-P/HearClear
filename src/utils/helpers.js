import { Alert, Platform, ToastAndroid } from "react-native";
import { APP_CONSTANTS } from "./constants";

export class Helpers {
  static showToast(message, duration = ToastAndroid.SHORT) {
    if (Platform.OS === "android") {
      ToastAndroid.show(message, duration);
    } else {
      // For iOS, use Alert or a custom toast
      Alert.alert("Info", message);
    }
  }

  static formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  static formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  static isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  static getRandomColor() {
    const colors = [
      "#FF6B6B",
      "#4ECDC4",
      "#FFD166",
      "#06D6A0",
      "#118AB2",
      "#EF476F",
      "#073B4C",
      "#7209B7",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  static sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  static capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

  static validateAmplification(value) {
    const { MIN_AMPLIFICATION, MAX_AMPLIFICATION } = APP_CONSTANTS.AUDIO;
    return Math.max(MIN_AMPLIFICATION, Math.min(MAX_AMPLIFICATION, value));
  }

  static simulateAudioLevel() {
    // Simulate audio levels for visualization
    return Math.floor(Math.random() * 100);
  }

  static generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}

// Export commonly used functions
export const formatTime = (date) => {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString();
};

export const truncateText = (text, maxLength = 100) => {
  if (text.length <= maxLength) return text;
  return text.substr(0, maxLength) + "...";
};

export const calculateWPM = (text, minutes) => {
  const words = text.trim().split(/\s+/).length;
  return Math.round(words / minutes);
};

export default Helpers;

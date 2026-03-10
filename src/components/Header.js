import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image, // 🔥 ADD THIS
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";

const Header = ({
  title,
  subtitle,
  isProcessing,
  azureActive,
  onMenuPress,
  onNotificationPress,
}) => {
  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2E7D32" barStyle="light-content" />

      {/* Top status bar */}
      <View style={styles.statusBar}>
        {/* 🔥 Add logo and app name */}
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/logo-small.png")} // Your logo file
            style={styles.smallLogo}
            resizeMode="contain"
          />
          <Text style={styles.appName}>HearClear</Text>
        </View>

        <View style={styles.statusIcons}>
          {isProcessing && (
            <View style={styles.processingBadge}>
              <View style={styles.processingDot} />
              <Text style={styles.processingText}>LIVE</Text>
            </View>
          )}

          {azureActive && (
            <View style={styles.azureBadge}>
              <Icon name="cloud" size={12} color="white" />
              <Text style={styles.azureText}>Azure AI</Text>
            </View>
          )}
        </View>
      </View>

      {/* Main header content */}
      <View style={styles.mainHeader}>
        {/* Left section - Menu button */}
        <TouchableOpacity style={styles.menuButton} onPress={onMenuPress}>
          <Icon name="menu" size={24} color="white" />
        </TouchableOpacity>

        {/* Center section - Title with BIGGER LOGO */}
        <View style={styles.titleContainer}>
          <Image
            source={require("../../assets/logo.png")} // Your main logo file
            style={styles.mainLogo}
            resizeMode="contain"
          />
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>

        {/* Right section - Notification button */}
        <TouchableOpacity
          style={styles.notificationButton}
          onPress={onNotificationPress}
        >
          <Icon name="notifications" size={22} color="white" />
          <View style={styles.notificationDot} />
        </TouchableOpacity>
      </View>

      {/* Quick stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Icon name="hearing" size={14} color="rgba(255,255,255,0.8)" />
          <Text style={styles.statText}>Hearing Assistant</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Icon name="mic" size={14} color="rgba(255,255,255,0.8)" />
          <Text style={styles.statText}>Real-time Audio</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Icon name="translate" size={14} color="rgba(255,255,255,0.8)" />
          <Text style={styles.statText}>AI Translation</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#2E7D32",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingTop: 40,
    paddingBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  statusBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  // 🔥 ADD these new styles for logo
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  smallLogo: {
    width: 24,
    height: 24,
    borderRadius: 6,
    marginRight: 8,
  },
  appName: {
    fontSize: 14,
    fontWeight: "600",
    color: "white",
  },
  mainLogo: {
    width: 50,
    height: 50,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
  },
  // Rest of the styles remain the same...
  statusIcons: {
    flexDirection: "row",
    gap: 8,
  },
  processingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  processingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF5252",
    marginRight: 4,
  },
  processingText: {
    fontSize: 10,
    fontWeight: "600",
    color: "white",
  },
  azureBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(33, 150, 243, 0.8)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  azureText: {
    fontSize: 10,
    fontWeight: "600",
    color: "white",
    marginLeft: 4,
  },
  timeContainer: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "500",
    color: "white",
  },
  mainHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  notificationButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    position: "relative",
  },
  notificationDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF5252",
    borderWidth: 1,
    borderColor: "#2E7D32",
  },
  titleContainer: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    textAlign: "center",
  },
  statsBar: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statDivider: {
    width: 1,
    height: 16,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  statText: {
    fontSize: 12,
    fontWeight: "500",
    color: "rgba(255,255,255,0.8)",
    marginLeft: 6,
  },
});

export default Header;

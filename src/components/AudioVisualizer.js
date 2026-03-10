import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Dimensions } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";

const { width } = Dimensions.get("window");

const AudioVisualizer = ({ audioLevel, isProcessing }) => {
  const animation = useRef(new Animated.Value(0)).current;
  const bars = useRef(
    Array(20)
      .fill(0)
      .map(() => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (isProcessing && audioLevel > 0) {
      // Animate main level
      Animated.timing(animation, {
        toValue: audioLevel,
        duration: 150,
        useNativeDriver: false,
      }).start();

      // Animate bars
      bars.forEach((bar, index) => {
        const delay = index * 50;
        const height = Math.max(10, audioLevel * 0.6 + Math.random() * 30);

        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(bar, {
            toValue: height,
            duration: 200,
            useNativeDriver: false,
          }),
          Animated.timing(bar, {
            toValue: 10,
            duration: 300,
            useNativeDriver: false,
          }),
        ]).start();
      });
    } else {
      // Reset animations when not processing
      animation.setValue(0);
      bars.forEach((bar) => bar.setValue(0));
    }
  }, [audioLevel, isProcessing]);

  const getLevelColor = () => {
    if (audioLevel < 30) return "#4CAF50"; // Green
    if (audioLevel < 70) return "#FF9800"; // Orange
    return "#F44336"; // Red
  };

  const getLevelDescription = () => {
    if (audioLevel === 0) return "No audio input detected";
    if (audioLevel < 30) return "Low audio level";
    if (audioLevel < 70) return "Moderate audio level";
    return "High audio level - consider lowering amplification";
  };

  if (!isProcessing) {
    return (
      <View style={styles.container}>
        <View style={styles.inactiveContainer}>
          <Icon name="graphic-eq" size={40} color="#E0E0E0" />
          <Text style={styles.inactiveText}>Audio visualizer inactive</Text>
          <Text style={styles.inactiveSubtext}>
            Start hearing assistance to see real-time audio levels
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="graphic-eq" size={20} color="#1a1a1a" />
        <Text style={styles.title}>Live Audio Visualization</Text>
        <View
          style={[styles.levelIndicator, { backgroundColor: getLevelColor() }]}
        >
          <Text style={styles.levelText}>{Math.round(audioLevel)}%</Text>
        </View>
      </View>

      {/* Main Level Bar */}
      <View style={styles.mainLevelContainer}>
        <Animated.View
          style={[
            styles.mainLevelBar,
            {
              width: animation.interpolate({
                inputRange: [0, 100],
                outputRange: ["0%", "100%"],
              }),
              backgroundColor: getLevelColor(),
            },
          ]}
        />
        <View style={styles.levelMarkers}>
          <Text style={styles.markerText}>0</Text>
          <Text style={styles.markerText}>25</Text>
          <Text style={styles.markerText}>50</Text>
          <Text style={styles.markerText}>75</Text>
          <Text style={styles.markerText}>100</Text>
        </View>
      </View>

      {/* Frequency Bars */}
      <View style={styles.barsContainer}>
        {bars.map((bar, index) => (
          <Animated.View
            key={index}
            style={[
              styles.bar,
              {
                height: bar.interpolate({
                  inputRange: [0, 100],
                  outputRange: [10, 60],
                }),
                backgroundColor: getLevelColor(),
                opacity: bar.interpolate({
                  inputRange: [0, 100],
                  outputRange: [0.3, 0.9],
                }),
              },
            ]}
          />
        ))}
      </View>

      {/* Description */}
      <View style={styles.descriptionContainer}>
        <Icon name="info" size={14} color="#666" />
        <Text style={styles.descriptionText}>{getLevelDescription()}</Text>
      </View>

      {/* Status Indicators */}
      <View style={styles.statusIndicators}>
        <View style={styles.statusItem}>
          <View
            style={[styles.statusDot, { backgroundColor: getLevelColor() }]}
          />
          <Text style={styles.statusText}>Input Level</Text>
        </View>
        <View style={styles.statusItem}>
          <View style={styles.statusDotProcessing} />
          <Text style={styles.statusText}>Real-time Processing</Text>
        </View>
        <View style={styles.statusItem}>
          <Icon name="waves" size={12} color="#2196F3" />
          <Text style={styles.statusText}>Frequency Analysis</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
    margin: 16,
    marginTop: 8,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inactiveContainer: {
    alignItems: "center",
    padding: 20,
  },
  inactiveText: {
    fontSize: 16,
    color: "#BDBDBD",
    marginTop: 12,
    fontWeight: "500",
  },
  inactiveSubtext: {
    fontSize: 12,
    color: "#9E9E9E",
    marginTop: 4,
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
    flex: 1,
  },
  levelIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  mainLevelContainer: {
    height: 30,
    backgroundColor: "#F5F5F5",
    borderRadius: 15,
    marginBottom: 20,
    overflow: "hidden",
    position: "relative",
  },
  mainLevelBar: {
    height: "100%",
    borderRadius: 15,
  },
  levelMarkers: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  markerText: {
    color: "#666",
    fontSize: 10,
    fontWeight: "500",
  },
  barsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 60,
    marginBottom: 16,
  },
  bar: {
    width: 4,
    borderRadius: 2,
    marginHorizontal: 1,
  },
  descriptionContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  statusIndicators: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statusItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusDotProcessing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4CAF50",
    marginRight: 6,
    opacity: 0.7,
  },
  statusText: {
    fontSize: 10,
    color: "#666",
  },
});

export default AudioVisualizer;

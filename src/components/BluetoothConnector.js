import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import BluetoothService from "../services/BluetoothService";

const BluetoothConnector = ({
  connectedDevice,
  onDeviceConnected,
  onDeviceDisconnected,
  onHelpPress,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(false);
  const [systemDeviceCheck, setSystemDeviceCheck] = useState(0);

  useEffect(() => {
    checkBluetoothStatus();
    setupBluetoothListeners();

    // Auto-check for system-connected devices
    const interval = setInterval(() => {
      checkSystemConnectedDevices();
      setSystemDeviceCheck(prev => prev + 1);
    }, 3000);

    return () => {
      BluetoothService.cleanup();
      clearInterval(interval);
    };
  }, []);

  const checkSystemConnectedDevices = async () => {
    try {
      // Use Native Module for Android
      if (Platform.OS === 'android' && !connectedDevice) {
        const { NativeModules } = require('react-native');
        if (NativeModules.HearClearNative) {
          const result = await NativeModules.HearClearNative.getConnectedDevices();
          console.log('🔍 System device check:', result);
          
          if (result.hasDevice) {
            // Create a device object from system info
            const systemDevice = {
              id: 'system-' + result.deviceType,
              name: result.deviceName,
              isConnected: true,
              isSystemConnected: true,
              deviceType: result.deviceType
            };
            
            console.log('✅ Found system-connected device:', systemDevice);
            onDeviceConnected(systemDevice);
            return;
          }
        }
      }

      // Fallback to BLE scanning
      const connectedDevices = await BluetoothService.getConnectedDevices();
      if (connectedDevices.length > 0 && !connectedDevice) {
        console.log('✅ Found BLE device:', connectedDevices[0]);
        onDeviceConnected(connectedDevices[0]);
      }
    } catch (error) {
      console.log('System device check error:', error.message);
    }
  };

  const checkBluetoothStatus = async () => {
    try {
      const enabled = await BluetoothService.isBluetoothEnabled();
      setBluetoothEnabled(enabled);

      // Check for already connected devices
      const connectedDevices = await BluetoothService.getConnectedDevices();
      console.log('📱 Initial device check found:', connectedDevices.length, 'devices');
      
      if (connectedDevices.length > 0 && !connectedDevice) {
        console.log('🔄 Auto-connecting to:', connectedDevices[0].name);
        onDeviceConnected(connectedDevices[0]);
      } else {
        // Try system check immediately
        checkSystemConnectedDevices();
      }
    } catch (error) {
      console.error("Bluetooth status check error:", error);
    }
  };

  const setupBluetoothListeners = () => {
    BluetoothService.addEventListener("deviceConnected", handleDeviceConnected);
    BluetoothService.addEventListener(
      "deviceDisconnected",
      handleDeviceDisconnected,
    );
    BluetoothService.addEventListener("deviceFound", handleDeviceFound);
    BluetoothService.addEventListener("scanError", handleScanError);
    BluetoothService.addEventListener("bluetoothState", handleBluetoothState);
  };

  const handleDeviceConnected = (device) => {
    console.log('🎧 Device connected event:', device.name);
    setIsConnecting(false);
    setIsScanning(false);
    onDeviceConnected(device);
    setShowModal(false);
    Alert.alert("Connected!", `Successfully connected to ${device.name}`);
  };

  const handleDeviceDisconnected = (data) => {
    console.log('📴 Device disconnected');
    onDeviceDisconnected();
    if (connectedDevice) {
      Alert.alert("Disconnected", "Bluetooth device disconnected");
    }
  };

  const handleDeviceFound = (device) => {
    setDevices((prevDevices) => {
      const exists = prevDevices.find((d) => d.id === device.id);
      if (exists) {
        return prevDevices.map((d) =>
          d.id === device.id ? { ...d, rssi: device.rssi } : d,
        );
      }
      return [...prevDevices, device];
    });
  };

  const handleScanError = (error) => {
    setIsScanning(false);
    console.error('Scan error:', error);
    Alert.alert("Scan Error", error.message || "Failed to scan for devices");
  };

  const handleBluetoothState = (state) => {
    setBluetoothEnabled(state.state === "PoweredOn");
  };

  const startScan = async () => {
    if (!bluetoothEnabled) {
      Alert.alert(
        "Bluetooth Disabled",
        "Please enable Bluetooth in your device settings",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Open Settings",
            onPress: () => {
              // Open Bluetooth settings
            },
          },
        ],
      );
      return;
    }

    setIsScanning(true);
    setDevices([]);
    setShowModal(true);

    const success = await BluetoothService.startScanning();
    if (!success) {
      setIsScanning(false);
      Alert.alert("Error", "Failed to start scanning. Check permissions.");
    }
  };

  const connectToDevice = async (device) => {
    setIsConnecting(true);
    try {
      console.log('🔗 Connecting to device:', device.name);
      await BluetoothService.connectToDevice(device.id);
    } catch (error) {
      setIsConnecting(false);
      console.error('Connection failed:', error);
      Alert.alert(
        "Connection Failed",
        error.message || "Could not connect to device",
      );
    }
  };

  const disconnectDevice = async () => {
    try {
      console.log('🔌 Disconnecting device');
      await BluetoothService.disconnectDevice();
    } catch (error) {
      console.error('Disconnect failed:', error);
      Alert.alert("Error", "Failed to disconnect device");
    }
  };

  const stopScan = () => {
    BluetoothService.stopScanning();
    setIsScanning(false);
  };

  const renderDeviceList = () => {
    if (devices.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Icon name="bluetooth-searching" size={50} color="#E0E0E0" />
          <Text style={styles.emptyText}>No devices found</Text>
          <Text style={styles.emptySubtext}>
            Make sure your headset is in pairing mode and nearby
          </Text>
          <Text style={styles.emptyHint}>
            System-connected headsets will auto-detect
          </Text>
        </View>
      );
    }

    return devices.map((device) => (
      <TouchableOpacity
        key={device.id}
        style={styles.deviceItem}
        onPress={() => connectToDevice(device)}
        disabled={isConnecting}
      >
        <View style={styles.deviceInfo}>
          <View style={styles.deviceIcon}>
            <Icon name="headset" size={24} color="#2196F3" />
          </View>
          <View style={styles.deviceDetails}>
            <Text style={styles.deviceName}>
              {device.name || "Unknown Device"}
            </Text>
            <Text style={styles.deviceId}>{device.id.substring(0, 20)}...</Text>
            <View style={styles.deviceStats}>
              <Text style={styles.deviceRSSI}>RSSI: {device.rssi} dBm</Text>
              {device.isConnectable && (
                <Text style={styles.connectableText}>Connectable</Text>
              )}
            </View>
          </View>
        </View>
        {isConnecting ? (
          <ActivityIndicator size="small" color="#2196F3" />
        ) : (
          <Icon name="chevron-right" size={20} color="#666" />
        )}
      </TouchableOpacity>
    ));
  };

  const renderModal = () => (
    <Modal
      visible={showModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => {
        stopScan();
        setShowModal(false);
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Icon name="bluetooth" size={24} color="#2196F3" />
            <Text style={styles.modalTitle}>Available Devices</Text>
            <TouchableOpacity
              onPress={() => {
                stopScan();
                setShowModal(false);
              }}
            >
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.scanHeader}>
            <View style={styles.scanStatus}>
              {isScanning ? (
                <>
                  <ActivityIndicator size="small" color="#2196F3" />
                  <Text style={styles.scanningText}>
                    Scanning for devices...
                  </Text>
                </>
              ) : (
                <Text style={styles.scanStoppedText}>Scan stopped</Text>
              )}
            </View>
            <TouchableOpacity
              style={styles.rescanButton}
              onPress={startScan}
              disabled={isScanning}
            >
              <Icon name="refresh" size={16} color="#2196F3" />
              <Text style={styles.rescanText}>Rescan</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.deviceList}>
            {renderDeviceList()}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                stopScan();
                setShowModal(false);
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.helpButton} onPress={onHelpPress}>
              <Icon name="help" size={16} color="#666" />
              <Text style={styles.helpButtonText}>Help</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (connectedDevice) {
    return (
      <View style={styles.container}>
        <View style={styles.connectedContainer}>
          <View style={styles.connectedHeader}>
            <Icon name="bluetooth-connected" size={24} color="#4CAF50" />
            <Text style={styles.connectedTitle}>Connected Device</Text>
            <TouchableOpacity
              style={styles.disconnectButton}
              onPress={disconnectDevice}
            >
              <Icon name="link-off" size={16} color="#F44336" />
              <Text style={styles.disconnectText}>Disconnect</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.deviceDetails}>
            <Text style={styles.deviceNameConnected}>
              {connectedDevice.name}
            </Text>
            <Text style={styles.deviceType}>
              {connectedDevice.isSystemConnected ? "System Connected" : "App Connected"}
            </Text>
            <View style={styles.deviceInfoRow}>
              <View style={styles.infoItem}>
                <Icon name="check-circle" size={14} color="#4CAF50" />
                <Text style={styles.infoText}>Ready</Text>
              </View>
              <View style={styles.infoItem}>
                <Icon name="headset" size={14} color="#2196F3" />
                <Text style={styles.infoText}>Audio Ready</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.changeDeviceButton}
            onPress={startScan}
          >
            <Icon name="swap-horiz" size={16} color="#2196F3" />
            <Text style={styles.changeDeviceText}>Change Device</Text>
          </TouchableOpacity>
        </View>
        {renderModal()}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.disconnectedContainer}>
        <View style={styles.header}>
          <Icon name="bluetooth" size={24} color="#2196F3" />
          <Text style={styles.title}>Bluetooth Headset</Text>
          <TouchableOpacity style={styles.helpIcon} onPress={onHelpPress}>
            <Icon name="help-outline" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Icon name="headset-off" size={60} color="#BDBDBD" />
          <Text style={styles.statusText}>No headset connected</Text>
          <Text style={styles.subText}>
            Connect a Bluetooth headset for the best hearing assistance experience
          </Text>

          <TouchableOpacity style={styles.connectButton} onPress={startScan}>
            <Icon name="bluetooth" size={20} color="white" />
            <Text style={styles.connectButtonText}>Scan for Headsets</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipContainer}>
          <Icon name="lightbulb" size={16} color="#FFC107" />
          <Text style={styles.tipText}>
            Tip: Connect your headset in phone Settings first, then open HearClear
          </Text>
        </View>
        
        <View style={styles.autoDetectInfo}>
          <ActivityIndicator size="small" color="#2196F3" />
          <Text style={styles.autoDetectText}>
            Auto-detecting system-connected devices...
          </Text>
        </View>
      </View>
      {renderModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "white",
    margin: 16,
    marginTop: 0,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  disconnectedContainer: {
    padding: 20,
  },
  connectedContainer: {
    padding: 20,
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
  helpIcon: {
    padding: 4,
  },
  content: {
    alignItems: "center",
    paddingVertical: 20,
  },
  statusText: {
    fontSize: 16,
    color: "#BDBDBD",
    marginTop: 16,
    fontWeight: "500",
  },
  subText: {
    fontSize: 12,
    color: "#9E9E9E",
    marginTop: 8,
    textAlign: "center",
    marginBottom: 24,
  },
  connectButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2196F3",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 8,
  },
  connectButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  tipContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFDE7",
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#FFC107",
  },
  tipText: {
    fontSize: 12,
    color: "#FF8F00",
    marginLeft: 8,
    flex: 1,
  },
  connectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  connectedTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
    flex: 1,
  },
  disconnectButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#FFEBEE",
  },
  disconnectText: {
    color: "#F44336",
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  deviceDetails: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  deviceNameConnected: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  deviceType: {
    fontSize: 12,
    color: "#666",
    marginBottom: 12,
  },
  deviceInfoRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  changeDeviceButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#E3F2FD",
  },
  changeDeviceText: {
    color: "#2196F3",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },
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
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a1a",
    flex: 1,
    marginLeft: 12,
  },
  scanHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#F5F5F5",
  },
  scanStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  scanningText: {
    fontSize: 14,
    color: "#2196F3",
    marginLeft: 8,
  },
  scanStoppedText: {
    fontSize: 14,
    color: "#666",
  },
  rescanButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#E3F2FD",
  },
  rescanText: {
    color: "#2196F3",
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  deviceList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyState: {
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#BDBDBD",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 12,
    color: "#9E9E9E",
    marginTop: 4,
    textAlign: "center",
  },
  emptyHint: {
    fontSize: 11,
    color: "#2196F3",
    marginTop: 8,
    fontStyle: "italic",
    textAlign: "center",
  },
  deviceItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  deviceInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  deviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  deviceDetails: {
    flex: 1,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  deviceId: {
    fontSize: 10,
    color: "#666",
    marginBottom: 4,
  },
  deviceStats: {
    flexDirection: "row",
  },
  deviceRSSI: {
    fontSize: 10,
    color: "#666",
    marginRight: 12,
  },
  connectableText: {
    fontSize: 10,
    color: "#4CAF50",
  },
  modalFooter: {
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
  helpButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
  },
  helpButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    marginLeft: 8,
  },
  autoDetectInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    padding: 8,
    backgroundColor: "#E3F2FD",
    borderRadius: 8,
  },
  autoDetectText: {
    fontSize: 12,
    color: "#2196F3",
    marginLeft: 8,
  },
});

export default BluetoothConnector;
import { Platform, PermissionsAndroid } from "react-native";

class PermissionService {
  constructor() {
    this.permissions = {
      android: [
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      ],
      ios: [],
    };
  }

  async requestAllPermissions() {
    if (Platform.OS === "android") {
      try {
        const granted = await PermissionsAndroid.requestMultiple(
          this.permissions.android,
        );

        // Check if all permissions were granted
        const allGranted = Object.values(granted).every(
          (result) => result === PermissionsAndroid.RESULTS.GRANTED,
        );

        return {
          success: allGranted,
          permissions: granted,
        };
      } catch (error) {
        console.error("Permission error:", error);
        return { success: false, error };
      }
    }

    // iOS permissions would be handled differently
    return { success: true, permissions: {} };
  }

  async checkMicrophonePermission() {
    if (Platform.OS === "android") {
      const granted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );
      return granted;
    }
    return true; // iOS handled differently
  }

  async checkBluetoothPermission() {
    if (Platform.OS === "android") {
      const connectGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      );
      const scanGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      );
      return connectGranted && scanGranted;
    }
    return true;
  }
}

export default new PermissionService();

// Helper functions
export const checkPermissions = async () => {
  const permissionService = new PermissionService();
  return permissionService.requestAllPermissions();
};

export const requestPermissions = async () => {
  return checkPermissions();
};

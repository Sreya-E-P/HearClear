package com.hearclearazure;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;
import java.util.ArrayList;
import java.util.List;

public class PermissionModule extends ReactContextBaseJavaModule {
    private static final String MODULE_NAME = "PermissionModule";
    private ReactApplicationContext reactContext;
    
    public PermissionModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }
    
    @Override
    public String getName() {
        return MODULE_NAME;
    }
    
    @ReactMethod
    public void checkPermissions(Promise promise) {
        try {
            String[] requiredPermissions = getRequiredPermissions();
            WritableMap result = Arguments.createMap();
            
            for (String permission : requiredPermissions) {
                int status = ContextCompat.checkSelfPermission(reactContext, permission);
                result.putBoolean(permission, status == PackageManager.PERMISSION_GRANTED);
            }
            
            promise.resolve(result);
        } catch (Exception e) {
            promise.reject("PERMISSION_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void requestPermissions(Promise promise) {
        try {
            Activity activity = getCurrentActivity();
            if (activity == null) {
                promise.reject("NO_ACTIVITY", "No current activity");
                return;
            }
            
            String[] requiredPermissions = getRequiredPermissions();
            List<String> permissionsToRequest = new ArrayList<>();
            
            for (String permission : requiredPermissions) {
                if (ContextCompat.checkSelfPermission(reactContext, permission) != PackageManager.PERMISSION_GRANTED) {
                    permissionsToRequest.add(permission);
                }
            }
            
            if (permissionsToRequest.isEmpty()) {
                promise.resolve(true);
            } else {
                ActivityCompat.requestPermissions(
                    activity,
                    permissionsToRequest.toArray(new String[0]),
                    1001
                );
                promise.resolve(false);
            }
        } catch (Exception e) {
            promise.reject("PERMISSION_ERROR", e.getMessage());
        }
    }
    
    private String[] getRequiredPermissions() {
        List<String> permissions = new ArrayList<>();
        
        // Always required
        permissions.add(Manifest.permission.RECORD_AUDIO);
        permissions.add(Manifest.permission.MODIFY_AUDIO_SETTINGS);
        
        // NEW: Android 14+ Foreground Service Microphone Permission
        if (Build.VERSION.SDK_INT >= 34) { // Android 14
            permissions.add("android.permission.FOREGROUND_SERVICE_MICROPHONE");
        }
        
        // Bluetooth permissions based on API level
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            permissions.add(Manifest.permission.BLUETOOTH_SCAN);
            permissions.add(Manifest.permission.BLUETOOTH_CONNECT);
        } else {
            permissions.add(Manifest.permission.ACCESS_FINE_LOCATION);
            permissions.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
        
        // Notification permission for Android 13+
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissions.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        
        return permissions.toArray(new String[0]);
    }
}
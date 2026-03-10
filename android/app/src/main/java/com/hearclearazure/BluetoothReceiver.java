package com.hearclearazure;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothHeadset;
import android.bluetooth.BluetoothProfile;
import android.util.Log;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class BluetoothReceiver extends BroadcastReceiver {
    private static final String TAG = "BluetoothReceiver";
    private static ReactApplicationContext reactContext;
    
    public static void setReactContext(ReactApplicationContext context) {
        reactContext = context;
    }
    
    private void sendEvent(String eventName, WritableMap params) {
        if (reactContext != null && reactContext.hasActiveCatalystInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
        }
    }
    
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        
        if (action == null) return;
        
        Log.d(TAG, "BluetoothReceiver: " + action);
        
        WritableMap params = Arguments.createMap();
        params.putString("action", action);
        
        switch (action) {
            case BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED:
                int state = intent.getIntExtra(BluetoothProfile.EXTRA_STATE, BluetoothProfile.STATE_DISCONNECTED);
                int previousState = intent.getIntExtra(BluetoothProfile.EXTRA_PREVIOUS_STATE, BluetoothProfile.STATE_DISCONNECTED);
                
                Log.d(TAG, "Bluetooth headset connection: " + 
                    stateToString(previousState) + " -> " + stateToString(state));
                
                params.putInt("state", state);
                params.putInt("previousState", previousState);
                params.putString("stateName", stateToString(state));
                sendEvent("onBluetoothHeadsetConnectionChanged", params);
                
                if (state == BluetoothProfile.STATE_CONNECTED) {
                    enableBluetoothSCO(context, true);
                }
                break;
                
            case BluetoothHeadset.ACTION_AUDIO_STATE_CHANGED:
                int audioState = intent.getIntExtra(BluetoothProfile.EXTRA_STATE, BluetoothHeadset.STATE_AUDIO_DISCONNECTED);
                Log.d(TAG, "Bluetooth audio state: " + audioStateToString(audioState));
                
                params.putInt("audioState", audioState);
                params.putString("audioStateName", audioStateToString(audioState));
                sendEvent("onBluetoothAudioStateChanged", params);
                break;
                
            case Intent.ACTION_HEADSET_PLUG:
                int headsetState = intent.getIntExtra("state", -1);
                int hasMicrophone = intent.getIntExtra("microphone", 0);
                String headsetName = intent.getStringExtra("name");
                
                Log.d(TAG, "Wired headset: state=" + headsetState + 
                      ", mic=" + hasMicrophone + ", name=" + headsetName);
                
                params.putInt("state", headsetState);
                params.putBoolean("hasMicrophone", hasMicrophone == 1);
                params.putString("name", headsetName);
                sendEvent("onWiredHeadsetPlugChanged", params);
                break;
                
            case AudioManager.ACTION_SCO_AUDIO_STATE_UPDATED:
                int scoState = intent.getIntExtra(AudioManager.EXTRA_SCO_AUDIO_STATE, AudioManager.SCO_AUDIO_STATE_DISCONNECTED);
                Log.d(TAG, "SCO audio state: " + scoStateToString(scoState));
                
                params.putInt("scoState", scoState);
                params.putString("scoStateName", scoStateToString(scoState));
                sendEvent("onSCOAudioStateUpdated", params);
                break;
                
            case BluetoothAdapter.ACTION_STATE_CHANGED:
                int btState = intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, BluetoothAdapter.ERROR);
                int prevBtState = intent.getIntExtra(BluetoothAdapter.EXTRA_PREVIOUS_STATE, BluetoothAdapter.ERROR);
                
                Log.d(TAG, "Bluetooth adapter state: " + 
                    btStateToString(prevBtState) + " -> " + btStateToString(btState));
                
                params.putInt("state", btState);
                params.putInt("previousState", prevBtState);
                params.putString("stateName", btStateToString(btState));
                sendEvent("onBluetoothAdapterStateChanged", params);
                break;
        }
    }
    
    public static void enableBluetoothSCO(Context context, boolean enable) {
        AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (audioManager != null) {
            try {
                if (enable) {
                    audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    audioManager.startBluetoothSco();
                    audioManager.setBluetoothScoOn(true);
                    Log.d(TAG, "Bluetooth SCO enabled and set to MODE_IN_COMMUNICATION");
                } else {
                    audioManager.stopBluetoothSco();
                    audioManager.setBluetoothScoOn(false);
                    audioManager.setMode(AudioManager.MODE_NORMAL);
                    Log.d(TAG, "Bluetooth SCO disabled");
                }
            } catch (SecurityException e) {
                Log.e(TAG, "Permission denied for SCO audio: " + e.getMessage());
            }
        }
    }
    
    private String stateToString(int state) {
        switch (state) {
            case BluetoothProfile.STATE_CONNECTED: return "CONNECTED";
            case BluetoothProfile.STATE_CONNECTING: return "CONNECTING";
            case BluetoothProfile.STATE_DISCONNECTED: return "DISCONNECTED";
            case BluetoothProfile.STATE_DISCONNECTING: return "DISCONNECTING";
            default: return "UNKNOWN(" + state + ")";
        }
    }
    
    private String audioStateToString(int state) {
        switch (state) {
            case BluetoothHeadset.STATE_AUDIO_CONNECTED: return "AUDIO_CONNECTED";
            case BluetoothHeadset.STATE_AUDIO_CONNECTING: return "AUDIO_CONNECTING";
            case BluetoothHeadset.STATE_AUDIO_DISCONNECTED: return "AUDIO_DISCONNECTED";
            default: return "UNKNOWN(" + state + ")";
        }
    }
    
    private String scoStateToString(int state) {
        switch (state) {
            case AudioManager.SCO_AUDIO_STATE_CONNECTED: return "SCO_CONNECTED";
            case AudioManager.SCO_AUDIO_STATE_CONNECTING: return "SCO_CONNECTING";
            case AudioManager.SCO_AUDIO_STATE_DISCONNECTED: return "SCO_DISCONNECTED";
            case AudioManager.SCO_AUDIO_STATE_ERROR: return "SCO_ERROR";
            default: return "UNKNOWN(" + state + ")";
        }
    }
    
    private String btStateToString(int state) {
        switch (state) {
            case BluetoothAdapter.STATE_OFF: return "OFF";
            case BluetoothAdapter.STATE_TURNING_ON: return "TURNING_ON";
            case BluetoothAdapter.STATE_ON: return "ON";
            case BluetoothAdapter.STATE_TURNING_OFF: return "TURNING_OFF";
            default: return "UNKNOWN(" + state + ")";
        }
    }
}
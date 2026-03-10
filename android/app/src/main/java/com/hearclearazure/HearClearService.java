package com.hearclearazure;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.IBinder;
import android.os.Process;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

public class HearClearService extends Service {
    private static final String TAG = "HearClearService";
    private static final String CHANNEL_ID = "hearclear_service_channel";
    private static final int NOTIFICATION_ID = 101;
    private static final int SAMPLE_RATE = 44100;
    private static final int CHANNEL_CONFIG = AudioFormat.CHANNEL_IN_MONO;
    private static final int AUDIO_FORMAT = AudioFormat.ENCODING_PCM_16BIT;
    private static final int BUFFER_SIZE = AudioRecord.getMinBufferSize(SAMPLE_RATE, CHANNEL_CONFIG, AUDIO_FORMAT);
    
    private float amplification = 2.0f;
    private boolean noiseReduction = true;
    private AudioRecord audioRecord;
    private AudioTrack audioTrack;
    private ExecutorService audioExecutor;
    private AtomicBoolean isProcessing = new AtomicBoolean(false);
    private AudioManager audioManager;
    private boolean isBluetoothSCOEnabled = false;
    
    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "HearClearService created");
        createNotificationChannel();
        audioExecutor = Executors.newSingleThreadExecutor();
        
        // Initialize AudioManager for Bluetooth SCO
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audioManager != null) {
            Log.d(TAG, "AudioManager initialized for Bluetooth SCO");
        }
    }
    
    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d(TAG, "HearClearService starting");
        
        if (intent != null) {
            amplification = intent.getFloatExtra("amplification", 2.0f);
            noiseReduction = intent.getBooleanExtra("noiseReduction", true);
        }
        
        // Create and show notification
        Notification notification = createServiceNotification();
        
        // FIX: Android 14+ requires foreground service type declaration
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) { // API 34+
            startForeground(
                NOTIFICATION_ID, 
                notification, 
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
        
        // Start audio processing with Bluetooth SCO
        startAudioProcessing();
        
        return START_STICKY;
    }
    
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "HearClear Audio Service",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Hearing assistance is running in background");
            channel.setShowBadge(false);
            
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }
    
    private Notification createServiceNotification() {
        String scoStatus = isBluetoothSCOEnabled ? " • Bluetooth SCO Active" : " • Speaker";
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("HearClear")
            .setContentText("Hearing assistance active • Amp: " + amplification + "x" + scoStatus)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setCategory(Notification.CATEGORY_SERVICE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build();
    }
    
    private void updateNotification() {
        Notification notification = createServiceNotification();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.notify(NOTIFICATION_ID, notification);
        }
    }
    
    private void startAudioProcessing() {
        if (isProcessing.get()) {
            Log.w(TAG, "Audio processing already running");
            return;
        }
        
        // Enable Bluetooth SCO audio routing for headset support
        enableBluetoothSCO(true);
        
        try {
            audioExecutor.execute(() -> {
                Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
                isProcessing.set(true);
                
                // Initialize audio components
                try {
                    audioRecord = new AudioRecord(
                        MediaRecorder.AudioSource.VOICE_COMMUNICATION,
                        SAMPLE_RATE,
                        CHANNEL_CONFIG,
                        AUDIO_FORMAT,
                        BUFFER_SIZE * 2
                    );
                    
                    audioTrack = new AudioTrack(
                        AudioManager.STREAM_MUSIC,
                        SAMPLE_RATE,
                        AudioFormat.CHANNEL_OUT_MONO,
                        AUDIO_FORMAT,
                        BUFFER_SIZE * 2,
                        AudioTrack.MODE_STREAM
                    );
                    
                    if (audioRecord.getState() != AudioRecord.STATE_INITIALIZED) {
                        Log.e(TAG, "Failed to initialize AudioRecord");
                        return;
                    }
                    
                    if (audioTrack.getState() != AudioTrack.STATE_INITIALIZED) {
                        Log.e(TAG, "Failed to initialize AudioTrack");
                        return;
                    }
                    
                    audioRecord.startRecording();
                    audioTrack.play();
                    
                    Log.d(TAG, "Audio processing started with amplification: " + amplification);
                    Log.d(TAG, "Audio source: VOICE_COMMUNICATION (optimized for headsets)");
                    Log.d(TAG, "Bluetooth SCO enabled: " + isBluetoothSCOEnabled);
                    
                    // Audio processing loop
                    byte[] buffer = new byte[BUFFER_SIZE];
                    short[] audioData = new short[buffer.length / 2];
                    long framesProcessed = 0;
                    
                    while (isProcessing.get()) {
                        int bytesRead = audioRecord.read(buffer, 0, buffer.length);
                        
                        if (bytesRead > 0) {
                            // Convert bytes to shorts for processing
                            ByteBuffer.wrap(buffer).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(audioData);
                            
                            // Apply audio processing
                            processAudio(audioData, bytesRead / 2);
                            
                            // Convert back to bytes
                            ByteBuffer.wrap(buffer).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().put(audioData);
                            
                            // Write to output
                            audioTrack.write(buffer, 0, bytesRead);
                            
                            // Update notification periodically
                            framesProcessed++;
                            if (framesProcessed % 100 == 0) {
                                // Calculate audio level for demo visibility
                                float audioLevel = calculateAudioLevel(audioData, bytesRead / 2);
                                Log.v(TAG, "Audio level: " + (audioLevel * 100) + "%");
                            }
                        }
                    }
                    
                } catch (Exception e) {
                    Log.e(TAG, "Audio processing error: " + e.getMessage(), e);
                } finally {
                    stopAudioProcessing();
                }
            });
            
        } catch (Exception e) {
            Log.e(TAG, "Failed to start audio processing: " + e.getMessage(), e);
        }
    }
    
    private void enableBluetoothSCO(boolean enable) {
        if (audioManager == null) {
            Log.w(TAG, "AudioManager not available for Bluetooth SCO");
            return;
        }
        
        try {
            if (enable) {
                // Set communication mode for headset optimization
                audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
                
                // Start Bluetooth SCO for headset audio routing
                audioManager.startBluetoothSco();
                audioManager.setBluetoothScoOn(true);
                
                // Also try to set communication mode for wired headsets
                audioManager.setSpeakerphoneOn(false);
                audioManager.setWiredHeadsetOn(false);
                
                isBluetoothSCOEnabled = true;
                Log.d(TAG, "Bluetooth SCO enabled - MODE_IN_COMMUNICATION");
                
                // Update notification to show SCO status
                updateNotification();
                
            } else {
                audioManager.stopBluetoothSco();
                audioManager.setBluetoothScoOn(false);
                audioManager.setMode(AudioManager.MODE_NORMAL);
                isBluetoothSCOEnabled = false;
                Log.d(TAG, "Bluetooth SCO disabled");
            }
        } catch (SecurityException e) {
            Log.e(TAG, "Permission denied for SCO audio: " + e.getMessage());
        } catch (Exception e) {
            Log.e(TAG, "Error enabling Bluetooth SCO: " + e.getMessage());
        }
    }
    
    private float calculateAudioLevel(short[] audioData, int samples) {
        if (samples == 0) return 0;
        
        float sum = 0;
        for (int i = 0; i < samples; i++) {
            sum += Math.abs(audioData[i]);
        }
        return sum / samples / 32768.0f; // Normalize to 0-1 range
    }
    
    private void processAudio(short[] audioData, int samples) {
        // Apply amplification
        for (int i = 0; i < samples; i++) {
            float sample = audioData[i] * amplification;
            
            // Apply noise reduction if enabled
            if (noiseReduction) {
                sample = applyNoiseReduction(sample, i, audioData, samples);
            }
            
            // Clamp to valid range
            if (sample > 32767) sample = 32767;
            if (sample < -32768) sample = -32768;
            
            audioData[i] = (short) sample;
        }
    }
    
    private float applyNoiseReduction(float sample, int index, short[] audioData, int samples) {
        // Simple moving average noise reduction
        int windowSize = 5;
        float sum = 0;
        int count = 0;
        
        for (int j = Math.max(0, index - windowSize); j < Math.min(samples, index + windowSize); j++) {
            sum += audioData[j];
            count++;
        }
        
        float average = sum / count;
        float threshold = Math.abs(average) * 1.5f;
        
        // Reduce noise if below threshold
        if (Math.abs(sample) < threshold) {
            return sample * 0.3f; // Reduce noise
        }
        
        return sample;
    }
    
    private void stopAudioProcessing() {
        isProcessing.set(false);
        
        // Disable Bluetooth SCO
        enableBluetoothSCO(false);
        
        try {
            if (audioRecord != null) {
                audioRecord.stop();
                audioRecord.release();
                audioRecord = null;
                Log.d(TAG, "AudioRecord stopped and released");
            }
            
            if (audioTrack != null) {
                audioTrack.stop();
                audioTrack.release();
                audioTrack = null;
                Log.d(TAG, "AudioTrack stopped and released");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error stopping audio processing: " + e.getMessage());
        }
        
        Log.d(TAG, "Audio processing stopped");
    }
    
    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d(TAG, "HearClearService destroyed");
        
        stopAudioProcessing();
        
        if (audioExecutor != null) {
            audioExecutor.shutdownNow();
            Log.d(TAG, "Audio executor shutdown");
        }
        
        stopForeground(true);
        Log.d(TAG, "Foreground service stopped");
    }
    
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
    
    // Helper method to check Bluetooth SCO status (for debugging)
    public boolean isBluetoothSCOActive() {
        if (audioManager != null) {
            return audioManager.isBluetoothScoOn();
        }
        return false;
    }
}
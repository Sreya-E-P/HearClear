import { NativeModules } from 'react-native';

export const applyAudioPatches = async () => {
  const { HearClearNative } = NativeModules;
  
  if (HearClearNative) {
    try {
      console.log("🎧 Applying audio patches for better quality...");
      
      // Set optimal audio parameters
      await HearClearNative.setAudioParam('mode', 'communication');
      await HearClearNative.setAudioParam('noise_suppression', 'aggressive');
      await HearClearNative.setAudioParam('gain', 'high');
      await HearClearNative.setAudioParam('sample_rate', '48000');
      await HearClearNative.setAudioParam('bit_depth', '16');
      await HearClearNative.setAudioParam('audio_cfg', 'speech_enhancement');
      await HearClearNative.setAudioParam('wired_device', 'on');
      await HearClearNative.setAudioParam('bt_sco', 'on');
      
      console.log('✅ Audio patches applied successfully');
      return true;
    } catch (error) {
      console.log('⚠️ Audio patches failed:', error.message);
      return false;
    }
  }
  return false;
};

// Quick optimization for hearing aid mode
export const optimizeForHearingAid = async () => {
  try {
    const { HearClearNative } = NativeModules;
    if (HearClearNative && HearClearNative.optimizeAudioSettings) {
      await HearClearNative.optimizeAudioSettings();
      console.log("🔊 Hearing aid optimization applied");
      return true;
    }
  } catch (error) {
    console.log("Optimization error:", error);
  }
  return false;
};
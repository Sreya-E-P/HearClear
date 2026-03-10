import { NativeModules, Platform } from "react-native";
import AudioRecord from "react-native-audio-record";
import Sound from "react-native-sound";
import { EventEmitter } from "events";

class AudioProcessor extends EventEmitter {
  constructor() {
    super();
    this.isRecording = false;
    this.isPlaying = false;
    this.amplification = 5.0;
    this.noiseReduction = true;
    this.sampleRate = 16000;
    this.bufferSize = 4096;
    this.audioChunks = [];
    this.audioLevel = 0;
    this.isProcessing = false;

    // Initialize audio
    this.initAudio();
  }

  initAudio() {
    const options = {
      sampleRate: this.sampleRate,
      channels: 1,
      bitsPerSample: 16,
      audioSource: 6, // VOICE_COMMUNICATION
      wavFile: "hearclear_recording.wav",
    };

    AudioRecord.init(options);

    // Setup audio events
    AudioRecord.on("data", (data) => {
      this.processAudioBuffer(data);
    });

    // Initialize sound for playback testing
    Sound.setCategory("Playback");
  }

  async startProcessing(options = {}) {
    try {
      this.amplification = options.amplification || 2.0;
      this.noiseReduction = options.noiseReduction !== false;

      // Start recording
      await AudioRecord.start();
      this.isRecording = true;
      this.isProcessing = true;

      // Start processing loop
      this.processingInterval = setInterval(() => {
        this.simulateAudioProcessing();
      }, 100);

      this.emit("status", {
        status: "started",
        amplification: this.amplification,
      });
      return true;
    } catch (error) {
      console.error("Audio start error:", error);
      this.emit("error", { type: "start", error: error.message });
      return false;
    }
  }

  async stopProcessing() {
    try {
      if (this.isRecording) {
        await AudioRecord.stop();
        this.isRecording = false;
      }

      if (this.processingInterval) {
        clearInterval(this.processingInterval);
      }

      this.isProcessing = false;
      this.audioLevel = 0;

      this.emit("status", { status: "stopped" });
      return true;
    } catch (error) {
      console.error("Audio stop error:", error);
      return false;
    }
  }

  processAudioBuffer(buffer) {
    if (!this.isProcessing) return;

    try {
      // Convert buffer to array
      const audioArray = Array.from(buffer);

      // Apply amplification
      let processed = this.applyAmplification(audioArray);

      // Apply noise reduction
      if (this.noiseReduction) {
        processed = this.applyNoiseReduction(processed);
      }

      // Apply compression
      processed = this.applyCompression(processed);

      // Calculate audio level
      this.audioLevel = this.calculateAudioLevel(processed);

      // Emit audio data for visualization
      this.emit("audioData", {
        level: this.audioLevel,
        buffer: processed,
        timestamp: Date.now(),
      });

      // Store for playback
      this.audioChunks.push(processed);
      if (this.audioChunks.length > 50) {
        this.audioChunks.shift();
      }
    } catch (error) {
      console.error("Audio processing error:", error);
    }
  }

  applyAmplification(buffer) {
    const gain = this.amplification;
    return buffer.map((sample) => {
      const amplified = sample * gain;
      // Clamp to 16-bit range
      return Math.max(-32768, Math.min(32767, amplified));
    });
  }

  applyNoiseReduction(buffer) {
    // Simple noise gate implementation
    const threshold = 500;
    return buffer.map((sample) => {
      if (Math.abs(sample) < threshold) {
        return sample * 0.3; // Reduce low-level noise
      }
      return sample;
    });
  }

  applyCompression(buffer) {
    const threshold = 10000;
    const ratio = 4;

    return buffer.map((sample) => {
      const absSample = Math.abs(sample);
      if (absSample > threshold) {
        const gainReduction = (absSample - threshold) / ratio;
        return sample > 0
          ? threshold + gainReduction
          : -threshold - gainReduction;
      }
      return sample;
    });
  }

  calculateAudioLevel(buffer) {
    if (!buffer || buffer.length === 0) return 0;

    // Calculate RMS
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    const rms = Math.sqrt(sum / buffer.length);

    // Normalize to 0-100
    const normalized = (rms / 32767) * 100;
    return Math.min(100, Math.max(0, Math.round(normalized)));
  }

  simulateAudioProcessing() {
    // For demo/testing when real audio isn't available
    if (!this.isProcessing) return;

    const simulatedLevel = Math.min(
      100,
      20 +
        Math.random() * 30 * this.amplification +
        Math.sin(Date.now() / 500) * 15,
    );

    this.audioLevel = Math.round(simulatedLevel);

    this.emit("audioData", {
      level: this.audioLevel,
      timestamp: Date.now(),
      isSimulated: true,
    });
  }

  setAmplification(value) {
    this.amplification = Math.max(1.0, Math.min(5.0, value));
    this.emit("settingChanged", { amplification: this.amplification });
  }

  setNoiseReduction(enabled) {
    this.noiseReduction = enabled;
    this.emit("settingChanged", { noiseReduction: enabled });
  }

  async playTestSound() {
    return new Promise((resolve, reject) => {
      const whoosh = new Sound("test.mp3", Sound.MAIN_BUNDLE, (error) => {
        if (error) {
          console.error("Failed to load sound", error);
          reject(error);
          return;
        }

        whoosh.play((success) => {
          if (success) {
            console.log("Test sound played successfully");
            resolve();
          } else {
            reject(new Error("Playback failed"));
          }
          whoosh.release();
        });
      });
    });
  }

  getStats() {
    return {
      isRecording: this.isRecording,
      isProcessing: this.isProcessing,
      amplification: this.amplification,
      noiseReduction: this.noiseReduction,
      audioLevel: this.audioLevel,
      sampleRate: this.sampleRate,
      chunksProcessed: this.audioChunks.length,
    };
  }

  cleanup() {
    this.stopProcessing();
    this.audioChunks = [];
    this.removeAllListeners();
  }
}

// Singleton instance
export default new AudioProcessor();

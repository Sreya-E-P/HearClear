import { Platform } from "react-native";

export class AudioUtils {
  static calculateRMS(buffer) {
    // Calculate Root Mean Square for audio level
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i];
    }
    return Math.sqrt(sum / buffer.length);
  }

  static normalizeAudioLevel(level, maxLevel = 32767) {
    // Normalize audio level to 0-100 range
    const normalized = (level / maxLevel) * 100;
    return Math.min(100, Math.max(0, normalized));
  }

  static applyGain(buffer, gain) {
    // Apply gain to audio buffer
    const result = new Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      result[i] = Math.max(-32768, Math.min(32767, buffer[i] * gain));
    }
    return result;
  }

  static lowPassFilter(buffer, sampleRate, cutoffFreq) {
    // Simple low-pass filter
    const RC = 1.0 / (2 * Math.PI * cutoffFreq);
    const dt = 1.0 / sampleRate;
    const alpha = dt / (RC + dt);

    const result = new Array(buffer.length);
    result[0] = buffer[0];

    for (let i = 1; i < buffer.length; i++) {
      result[i] = result[i - 1] + alpha * (buffer[i] - result[i - 1]);
    }

    return result;
  }

  static compressAudio(buffer, threshold, ratio) {
    // Simple audio compression
    const result = new Array(buffer.length);

    for (let i = 0; i < buffer.length; i++) {
      const sample = buffer[i];
      const absSample = Math.abs(sample);

      if (absSample > threshold) {
        const gainReduction = (absSample - threshold) / ratio;
        result[i] =
          sample > 0 ? threshold + gainReduction : -threshold - gainReduction;
      } else {
        result[i] = sample;
      }
    }

    return result;
  }

  static generateSineWave(frequency, duration, sampleRate = 44100) {
    // Generate test sine wave
    const samples = duration * sampleRate;
    const buffer = new Array(samples);
    const angularFreq = 2 * Math.PI * frequency;

    for (let i = 0; i < samples; i++) {
      buffer[i] = Math.sin((angularFreq * i) / sampleRate) * 32767 * 0.5;
    }

    return buffer;
  }

  static getAudioFormat() {
    return Platform.OS === "ios"
      ? { format: "lpcm", sampleRate: 16000, channels: 1 }
      : { sampleRate: 16000, channels: 1, bitsPerSample: 16 };
  }

  static calculateLatency(bufferSize, sampleRate) {
    // Calculate audio latency in milliseconds
    return (bufferSize / sampleRate) * 1000;
  }

  static convertToDecibels(value) {
    // Convert linear value to decibels
    return 20 * Math.log10(Math.max(value, 0.0001));
  }
}

export default AudioUtils;

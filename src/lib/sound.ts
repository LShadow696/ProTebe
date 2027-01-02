// Soft romantic sound effects (Web Audio) + mobile haptics.
export type HapticKind = "selection" | "light" | "success" | "error";
const PATTERNS: Record<HapticKind, number | number[]> = {
  selection: 8,
  light: 18,
  success: [15, 45, 25],
  error: [35, 45, 35],
};
export type FeedbackPreferences = { haptics: boolean; sounds: boolean };
const PREFERENCES_KEY = "protebe-feedback";
export function getFeedbackPreferences(): FeedbackPreferences {
  try {
    if (typeof window === "undefined") return { haptics: true, sounds: true };
    const value = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY) || "{}");
    return { haptics: value.haptics !== false, sounds: value.sounds !== false };
  } catch {
    return { haptics: true, sounds: true };
  }
}
export function saveFeedbackPreferences(value: FeedbackPreferences) {
  try { window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private lastHaptic = 0;

  /** Called by a real gesture so incoming sounds can play on mobile browsers. */
  unlock() {
    try { this.getContext(); } catch { /* audio unavailable */ }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined" || !getFeedbackPreferences().sounds) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playChime() {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.65);
      });
    } catch {
      /* ignore */
    }
  }

  playHeartbeat() {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(75, now + offset);
        osc.frequency.exponentialRampToValueAtTime(35, now + offset + 0.15);
        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
    } catch {
      /* ignore */
    }
  }

  playShutter() {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      /* ignore */
    }
  }

  haptic(value: HapticKind | number | number[] = "light") {
    if (!getFeedbackPreferences().haptics) return;
    const now = Date.now();
    if (now - this.lastHaptic < 70) return;
    const pattern = typeof value === "string" ? PATTERNS[value] : value;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        this.lastHaptic = now;
        navigator.vibrate(pattern);
      } catch {
        /* ignore */
      }
    }
  }
}

export const audio = new AudioManager();

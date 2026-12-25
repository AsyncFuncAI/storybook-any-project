// Sound on the phone: a player that keeps time and makes none.
import { useEffect, useState } from "react";
/// `__LIB_MIC__ = "off"`: the person said no to the microphone.
const yes = async () => { const on = (globalThis as { __LIB_MIC__?: string }).__LIB_MIC__ !== "off"; return { granted: on, status: on ? "granted" : "denied", canAskAgain: on, expires: "never" }; };
export const getRecordingPermissionsAsync = yes;
export const requestRecordingPermissionsAsync = yes;
export const setAudioModeAsync = async () => {};
class Player {
  playing = false; currentTime = 0; duration = 8; volume = 1; loop = false; muted = false; isLoaded = true; paused = true; playbackRate = 1;
  private timer: ReturnType<typeof setInterval> | undefined;
  heard = new Set<() => void>();
  play() {
    this.playing = true; this.paused = false;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.currentTime = Math.min(this.duration, this.currentTime + 0.1);
      if (this.currentTime >= this.duration) this.pause();
      this.heard.forEach((f) => f());
    }, 100);
    this.heard.forEach((f) => f());
  }
  pause() { this.playing = false; this.paused = true; clearInterval(this.timer); this.heard.forEach((f) => f()); }
  async seekTo(s: number) { this.currentTime = s; this.heard.forEach((f) => f()); }
  replace() {} remove() { clearInterval(this.timer); } release() { clearInterval(this.timer); }
  setPlaybackRate() {} addListener() { return { remove() {} }; }
}
export type AudioPlayer = Player;
export const createAudioPlayer = () => new Player();
export const useAudioPlayer = () => { const [p] = useState(() => new Player()); useEffect(() => () => p.release(), [p]); return p; };
export const useAudioPlayerStatus = (p: Player) => {
  const [, draw] = useState(0);
  useEffect(() => { const f = () => draw((n) => n + 1); p.heard.add(f); return () => void p.heard.delete(f); }, [p]);
  return { playing: p.playing, currentTime: p.currentTime, duration: p.duration, isLoaded: true, didJustFinish: p.currentTime >= p.duration, isBuffering: false };
};

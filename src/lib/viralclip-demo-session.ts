import { useSyncExternalStore } from "react";

export const demoEmail = "demo@viralclip.local";
export const demoPassword = "ViralClip-Demo-2026!";

const sessionKey = "viralclip-demo-session";
const sessionEvent = "viralclip:demo-session";
let memorySession: boolean | undefined;

function readDemoSession() {
  if (memorySession !== undefined) return memorySession;
  try {
    return window.sessionStorage.getItem(sessionKey) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(sessionEvent, listener);
  return () => window.removeEventListener(sessionEvent, listener);
}

export function setDemoSession(active: boolean) {
  try {
    if (active) window.sessionStorage.setItem(sessionKey, "1");
    else window.sessionStorage.removeItem(sessionKey);
    memorySession = undefined;
  } catch {
    memorySession = active;
  }
  window.dispatchEvent(new Event(sessionEvent));
}

export function useDemoSession() {
  return useSyncExternalStore(subscribe, readDemoSession, () => false);
}

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

function useAccessibilityFlag(
  read: () => Promise<boolean>,
  event: 'reduceMotionChanged' | 'screenReaderChanged',
): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    read().then((v) => alive && setEnabled(v)).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(event, (v: boolean) => setEnabled(v));
    return () => {
      alive = false;
      sub.remove();
    };
  }, [read, event]);
  return enabled;
}

export const useReduceMotion = () =>
  useAccessibilityFlag(AccessibilityInfo.isReduceMotionEnabled, 'reduceMotionChanged');

export const useScreenReader = () =>
  useAccessibilityFlag(AccessibilityInfo.isScreenReaderEnabled, 'screenReaderChanged');

/** Speak a message with VoiceOver / TalkBack. */
export function announce(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}

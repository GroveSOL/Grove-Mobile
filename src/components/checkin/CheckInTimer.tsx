/**
 * CheckInTimer — live countdown to today's check-in deadline.
 *
 * Urgency colour ladder:
 *   > 6 h  → green, normal weight
 *   2–6 h  → amber, medium weight
 *   < 2 h  → red, bold, slow pulse
 *   < 30 m → red, bold, fast pulse + haptic on first render
 *   past   → "Check-in window closed"
 */
import React, { useEffect, useRef, useState } from 'react';
import { Text, Animated, Easing } from 'react-native';
import * as Haptics from 'expo-haptics';
import { msUntil, formatCountdown } from '../../utils/time';

export interface CheckInTimerProps {
  /** ISO timestamp of the check-in deadline */
  deadlineIso: string;
  /** Additional Tailwind-style className overrides */
  className?: string;
}

type Urgency = 'safe' | 'warning' | 'danger' | 'critical' | 'closed';

function getUrgency(msLeft: number): Urgency {
  if (msLeft <= 0) return 'closed';
  if (msLeft < 30 * 60 * 1000) return 'critical';        // < 30 min
  if (msLeft < 2 * 60 * 60 * 1000) return 'danger';      // < 2 h
  if (msLeft < 6 * 60 * 60 * 1000) return 'warning';     // < 6 h
  return 'safe';
}

const URGENCY_STYLE: Record<Urgency, string> = {
  safe:     'text-grove-primary text-sm',
  warning:  'text-amber-400 text-sm font-medium',
  danger:   'text-red-400 text-sm font-bold',
  critical: 'text-red-500 text-sm font-bold',
  closed:   'text-grove-textMuted text-sm',
};

/**
 * Displays a live countdown to the check-in deadline with urgency styling and haptic warnings.
 */
export function CheckInTimer({ deadlineIso, className = '' }: CheckInTimerProps): React.JSX.Element {
  const [msLeft, setMsLeft] = useState(() => msUntil(deadlineIso));
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const hapticFired = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setMsLeft(msUntil(deadlineIso)), 1000);
    return () => clearInterval(id);
  }, [deadlineIso]);

  const urgency = getUrgency(msLeft);

  // Pulse animation for danger / critical
  useEffect(() => {
    if (urgency === 'danger' || urgency === 'critical') {
      pulseAnim.stopAnimation();
      const duration = urgency === 'critical' ? 400 : 900;
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.4, duration, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(pulseAnim, { toValue: 1, duration, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [urgency, pulseAnim]);

  // Haptic warning on first critical render
  useEffect(() => {
    if (urgency === 'critical' && !hapticFired.current) {
      hapticFired.current = true;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  }, [urgency]);

  if (urgency === 'closed') {
    return (
      <Text className={`text-grove-textMuted text-sm ${className}`}>
        Check-in window closed
      </Text>
    );
  }

  const label = formatCountdown(deadlineIso);

  if (urgency === 'safe' || urgency === 'warning') {
    return (
      <Text className={`${URGENCY_STYLE[urgency]} ${className}`}>
        ⏱ {label} left
      </Text>
    );
  }

  const AnimatedText = Animated.createAnimatedComponent(Text as any);
  return (
    <AnimatedText
      className={`${URGENCY_STYLE[urgency]} ${className}`}
      style={{ opacity: pulseAnim }}
    >
      🚨 {label} left
    </AnimatedText>
  );
}

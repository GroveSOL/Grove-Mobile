/**
 * SlashAnimation — dramatic full-screen overlay when a check-in is missed and stake is slashed.
 *
 * Design intent: This MUST feel like a financial consequence.
 * Do NOT make this fun, bouncy, or playful.
 * Dark flood from edges, red bolt, Playfair Display text, heavy haptic.
 *
 * Usage:
 *   <SlashAnimation
 *     visible={showSlash}
 *     slashAmountSol={100_000_000n}
 *     slashAmountUsdc={0n}
 *     destinationLabel="pod members"
 *     onDismiss={() => setShowSlash(false)}
 *   />
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { formatSol, formatUsdc } from '../../utils/tokens';

export interface SlashAnimationProps {
  /** Whether the overlay is visible */
  visible: boolean;
  /** Slashed SOL amount in lamports (0n if not staking SOL) */
  slashAmountSol?: bigint;
  /** Slashed USDC amount in 6-decimal units (0n if not staking USDC) */
  slashAmountUsdc?: bigint;
  /** Display name of the slash destination, e.g. "pod members", "Water.org", "🔥 burned" */
  destinationLabel: string;
  /** Called when the animation finishes (auto-dismiss after 2.5s) */
  onDismiss: () => void;
}

/**
 * Full-screen slash consequence overlay.
 * Plays a 2.5s animation with heavy haptic, then auto-dismisses.
 */
export function SlashAnimation({
  visible,
  slashAmountSol = 0n,
  slashAmountUsdc = 0n,
  destinationLabel,
  onDismiss,
}: SlashAnimationProps): React.JSX.Element {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const boltScale = useRef(new Animated.Value(0)).current;
  const boltOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (!visible) {
      backdropOpacity.setValue(0);
      boltScale.setValue(0);
      boltOpacity.setValue(0);
      textOpacity.setValue(0);
      textTranslateY.setValue(20);
      return;
    }

    // Heavy haptic: long warning pattern
    const triggerHaptic = async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setTimeout(() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }, 200);
      setTimeout(() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }, 500);
    };
    void triggerHaptic();

    // Backdrop floods in from edges
    Animated.sequence([
      Animated.timing(backdropOpacity, {
        toValue: 0.96,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // Bolt appears
      Animated.parallel([
        Animated.spring(boltScale, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
        Animated.timing(boltOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      // Text fades up
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Auto-dismiss after 2.5s
    const timer = setTimeout(onDismiss, 2500);
    return () => clearTimeout(timer);
  }, [visible, backdropOpacity, boltScale, boltOpacity, textOpacity, textTranslateY, onDismiss]);

  const slashLine =
    slashAmountSol > 0n
      ? `-◎ ${formatSol(slashAmountSol, 4)}`
      : slashAmountUsdc > 0n
      ? `-$${formatUsdc(slashAmountUsdc, 2)}`
      : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <Pressable
        className="flex-1 items-center justify-center"
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss slash notification"
      >
        {/* Dark backdrop */}
        <Animated.View
          style={{ opacity: backdropOpacity }}
          className="absolute inset-0 bg-bg-soil"
        />

        {/* Red edge glow borders */}
        <Animated.View
          style={{ opacity: backdropOpacity }}
          className="absolute inset-0 border-2 border-ember-red"
          pointerEvents="none"
        />

        {/* Content */}
        <View className="items-center px-8">
          {/* Bolt icon */}
          <Animated.Text
            style={{
              transform: [{ scale: boltScale }],
              opacity: boltOpacity,
            }}
            className="text-ember-red text-8xl mb-6"
          >
            ⚡
          </Animated.Text>

          {/* "Missed. Slashed." headline */}
          <Animated.View
            style={{
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            }}
            className="items-center"
          >
            <Text
              className="text-ember-red text-4xl font-display font-bold tracking-wide mb-3"
              style={{ fontFamily: 'Playfair Display' }}
            >
              Missed.{'\n'}Slashed.
            </Text>

            {slashLine && (
              <Text
                className="text-ember-red text-3xl font-mono font-bold mb-4"
                style={{ fontFamily: 'Roboto Mono' }}
              >
                {slashLine}
              </Text>
            )}

            <Text className="text-stone-muted text-base text-center">
              → {destinationLabel}
            </Text>

            <Text className="text-stone-faint text-xs mt-6 text-center">
              This is a real financial consequence.
            </Text>
          </Animated.View>
        </View>
      </Pressable>
    </Modal>
  );
}

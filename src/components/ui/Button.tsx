/**
 * Button — Grove design system button component.
 *
 * Variants:
 * - primary: grove-primary green CTA
 * - ghost: transparent with grove-deep border
 * - danger: ember-dim background with ember-red text (slash/void actions)
 * - skr: harvest-gold tinted for "Claim $SKR" and staking CTAs
 * - verify-approve: full-width green for pod verification
 * - verify-reject: smaller red for pod rejection
 */
import React from 'react';
import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import * as Haptics from 'expo-haptics';

export type ButtonVariant =
  | 'primary'
  | 'ghost'
  | 'danger'
  | 'skr'
  | 'verify-approve'
  | 'verify-reject';

export interface ButtonProps {
  /** Button label text */
  label: string;
  /** Tap handler */
  onPress: () => void;
  /** Visual style variant */
  variant?: ButtonVariant;
  /** Show loading spinner and disable press */
  loading?: boolean;
  /** Disable the button */
  disabled?: boolean;
  /** Optional left icon element */
  icon?: React.ReactNode;
  /** Additional class names */
  className?: string;
  /** Accessibility label override */
  accessibilityLabel?: string;
}

const VARIANT_CONTAINER: Record<ButtonVariant, string> = {
  primary:
    'bg-grove-primary rounded-grove py-4 items-center justify-center flex-row gap-2',
  ghost:
    'border border-grove-deep rounded-grove py-4 items-center justify-center flex-row gap-2',
  danger:
    'bg-ember-dim border border-border-ember rounded-grove py-4 items-center justify-center flex-row gap-2',
  skr:
    'bg-harvest-gold/20 border border-harvest-gold/40 rounded-grove py-4 items-center justify-center flex-row gap-2',
  'verify-approve':
    'bg-grove-primary rounded-grove py-4 items-center justify-center flex-row gap-2 w-full',
  'verify-reject':
    'bg-ember-dim border border-border-ember rounded-grove py-3 items-center justify-center flex-row gap-2',
};

const VARIANT_LABEL: Record<ButtonVariant, string> = {
  primary: 'text-bg-soil font-bold text-base',
  ghost: 'text-grove-primary font-semibold text-base',
  danger: 'text-ember-red font-semibold text-base',
  skr: 'text-harvest-bright font-semibold text-base',
  'verify-approve': 'text-bg-soil font-bold text-base',
  'verify-reject': 'text-ember-red font-semibold text-sm',
};

/**
 * GROVE design system button with haptic feedback and active scale animation.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  className = '',
  accessibilityLabel,
}: ButtonProps): React.JSX.Element {
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      className={`${VARIANT_CONTAINER[variant]} ${isDisabled ? 'opacity-50' : 'active:scale-95'} ${className}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'verify-approve' ? '#0C0F0A' : '#E8EDE6'}
        />
      ) : (
        <>
          {icon && <View>{icon}</View>}
          <Text className={VARIANT_LABEL[variant]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

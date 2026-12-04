import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text } from 'react-native';

import { colors } from '@/theme/tokens';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  tone?: 'light' | 'navy';
};

export function Chip({ label, selected, onPress, icon, disabled = false, tone = 'light' }: Props) {
  const navy = tone === 'navy';
  const frame = navy
    ? `border-gold ${selected ? 'bg-gold' : 'bg-navy'}`
    : selected ? 'border-navy bg-navy' : 'border-line bg-surface';
  const iconColor = navy ? colors.surface : selected ? colors.gold : colors.slate;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${frame}`}>
      {icon && <Ionicons name={icon} size={15} color={iconColor} />}
      <Text className={`font-semibold text-sm ${navy || selected ? 'text-white' : 'text-navy'}`}>{label}</Text>
    </Pressable>
  );
}

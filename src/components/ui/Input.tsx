import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/theme/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  value: string;
  onChangeText: (text: string) => void;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: boolean;
  tone?: 'light' | 'navy';
};

export function Input({ value, onChangeText, icon, error = false, tone = 'light', ...rest }: Props) {
  const navy = tone === 'navy';
  const frame = navy
    ? `border bg-navy ${error ? 'border-danger' : 'border-gold'}`
    : `border-2 bg-surface ${error ? 'border-danger' : 'border-navy'}`;
  return (
    <View className={`flex-row items-center gap-2 rounded-md px-4 ${frame}`}>
      {icon && <Ionicons name={icon} size={18} color={navy ? colors.surface : colors.navy} />}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={navy ? '#C9D3E0' : colors.slate}
        className={`flex-1 py-3 font-body text-base outline-none ${navy ? 'text-white' : 'text-navy'}`}
        {...rest}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear search text" hitSlop={10}>
          <Ionicons name="close-circle" size={20} color={navy ? colors.surface : colors.slate} />
        </Pressable>
      )}
    </View>
  );
}

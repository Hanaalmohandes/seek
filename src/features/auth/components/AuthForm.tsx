import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';

export function AuthShell({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle: string }>) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView className="flex-1 bg-navy" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View className="gap-2 px-6 pb-8" style={{ paddingTop: insets.top + 32 }}>
          <Text className="font-heavy text-sm tracking-widest text-gold">SEEK · BUE</Text>
          <Text className="font-heavy text-3xl text-white">{title}</Text>
          <Text className="font-body text-base text-white/80">{subtitle}</Text>
        </View>
        <View className="flex-1 gap-4 rounded-t-3xl border-t-4 border-gold bg-paper px-6 pt-6" style={{ paddingBottom: insets.bottom + 24 }}>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  label: string; value: string; onChangeText: (value: string) => void; error?: string;
};

export function AuthField({ label, error, ...input }: FieldProps) {
  return (
    <View className="gap-1">
      <Text className="font-semibold text-sm text-navy">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.slate}
        className={`rounded-md border-2 bg-surface px-4 py-3 font-body text-base text-navy outline-none ${error ? 'border-danger' : 'border-navy'}`}
        {...input}
      />
      {!!error && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{error}</Text>}
    </View>
  );
}

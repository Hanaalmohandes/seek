import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { routes } from '@/navigation/types';

import { AuthField, AuthShell } from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { authErrorMessage, MIN_PASSWORD, validateSignUp, type FieldErrors, type SignUpFields } from '../utils/validation';

const EMPTY: SignUpFields = { name: '', studentId: '', faculty: '', email: '', password: '', confirm: '' };

export default function SignUpScreen() {
  const { accountsAvailable, signUp } = useAuth();
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<SignUpFields>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof SignUpFields) => (value: string) => setFields(current => ({ ...current, [key]: value }));

  async function submit() {
    const found = validateSignUp(fields);
    setErrors(found); setMessage('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try { await signUp(fields); }
    catch (error) { setMessage(authErrorMessage(error)); }
    finally { setBusy(false); }
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace(routes.login()));

  return (
    <AuthShell title="Create account" subtitle="Save your timetable and profile to your Seek account.">
      {accountsAvailable ? <>
        <AuthField label="Full name" value={fields.name} onChangeText={set('name')} error={errors.name} autoComplete="name" textContentType="name" />
        <AuthField label="Student ID" value={fields.studentId} onChangeText={set('studentId')} error={errors.studentId} keyboardType="number-pad" placeholder="e.g. 239489" />
        <AuthField label="Faculty" value={fields.faculty} onChangeText={set('faculty')} error={errors.faculty} placeholder="e.g. Informatics and Computer Science" />
        <AuthField label="University email" value={fields.email} onChangeText={set('email')} error={errors.email}
          placeholder="name@bue.edu.eg" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
        <AuthField label="Password" value={fields.password} onChangeText={set('password')} error={errors.password}
          placeholder={`At least ${MIN_PASSWORD} characters`} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <AuthField label="Confirm password" value={fields.confirm} onChangeText={set('confirm')} error={errors.confirm}
          secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void submit()} />
        <AppButton label={busy ? 'Creating account…' : 'Create account'} icon="person-add-outline" disabled={busy} onPress={() => void submit()} />
        {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{message}</Text>}
      </> : <Text className="font-body text-base text-slate">Accounts need the Seek backend, which is not set up in this build.</Text>}
      <AppButton label="I already have an account" variant="ghost" disabled={busy} onPress={back} />
    </AuthShell>
  );
}

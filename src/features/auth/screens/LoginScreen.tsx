import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { routes } from '@/navigation/types';

import { AuthField, AuthShell } from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { authErrorMessage, validateSignIn, type FieldErrors, type SignInFields } from '../utils/validation';

export default function LoginScreen() {
  const { accountsAvailable, logIn, resetPassword, continueAsGuest } = useAuth();
  const [fields, setFields] = useState<SignInFields>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<SignInFields>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof SignInFields) => (value: string) => setFields(current => ({ ...current, [key]: value }));

  async function submit() {
    const found = validateSignIn(fields);
    setErrors(found); setMessage('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try { await logIn(fields.email, fields.password); }
    catch (error) { setMessage(authErrorMessage(error)); }
    finally { setBusy(false); }
  }

  async function forgot() {
    const found = validateSignIn({ ...fields, password: 'x' });
    if (found.email) { setErrors(found); return; }
    setBusy(true);
    try { await resetPassword(fields.email); setMessage('If an account uses this email, a reset link is on its way.'); }
    catch (error) { setMessage(authErrorMessage(error)); }
    finally { setBusy(false); }
  }

  return (
    <AuthShell title="Log in" subtitle="Your timetable and profile follow you to any phone.">
      {accountsAvailable ? <>
        <AuthField label="University email" value={fields.email} onChangeText={set('email')} error={errors.email}
          placeholder="name@bue.edu.eg" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" />
        <AuthField label="Password" value={fields.password} onChangeText={set('password')} error={errors.password}
          secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => void submit()} />
        <AppButton label={busy ? 'Logging in…' : 'Log in'} icon="log-in-outline" disabled={busy} onPress={() => void submit()} />
        {!!message && <Text accessibilityLiveRegion="polite" className="font-body text-sm text-danger">{message}</Text>}
        <AppButton label="Forgot password?" variant="ghost" disabled={busy} onPress={() => void forgot()} />
        <AppButton label="Create an account" variant="secondary" disabled={busy} onPress={() => router.push(routes.signUp())} />
      </> : <Text className="font-body text-base text-slate">Accounts need the Seek backend, which is not set up in this build. You can still use Seek; your details stay on this device.</Text>}
      <AppButton label="Continue without an account" variant="ghost" disabled={busy} onPress={() => void continueAsGuest()} />
    </AuthShell>
  );
}

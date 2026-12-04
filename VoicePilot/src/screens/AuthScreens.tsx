import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Field, Screen, s } from '../components/ui';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';
import { messageOf } from '../api/client';
import type { RootStackParamList } from '../types';

type P<K extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, K>;

export function WelcomeScreen({ navigation }: P<'Welcome'>) {
  return (
    <Screen scroll={false} style={{ backgroundColor: colors.blue }}>
      <View style={{ flex: 1, padding: 26, justifyContent: 'center' }}>
        <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
          <Text style={{ fontSize: 34 }}>🎙️</Text>
        </View>
        <Text style={{ fontSize: 40, fontWeight: '900', color: 'white' }}>VoicePilot</Text>
        <Text style={{ color: '#C9D8EC', fontSize: 18, lineHeight: 27, marginTop: 12 }}>
          Clearer conversations. Smarter calls. Your voice, guided by AI.
        </Text>
        <View style={{ gap: 12, marginTop: 48 }}>
          <Button title="Create account" onPress={() => navigation.navigate('Signup')} />
          <Button title="I already have an account" variant="secondary" onPress={() => navigation.navigate('Login')} />
          <Text style={{ color: '#9EB4D0', textAlign: 'center', marginTop: 8 }}>VoicePilot.com</Text>
        </View>
      </View>
    </Screen>
  );
}

const validEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);
const validPassword = (value: string) =>
  value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) &&
  /\d/.test(value) && /[^A-Za-z0-9]/.test(value);

export function SignupScreen({ navigation }: P<'Signup'>) {
  const { signup, oauth } = useAuth();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!validEmail(form.email)) next.email = 'Enter a valid email address.';
    if (form.phone.replace(/\D/g, '').length < 10) next.phone = 'Enter a valid phone number.';
    if (!validPassword(form.password)) next.password = 'Use 8+ characters with uppercase, lowercase, number, and special character.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await signup({ fullName: form.fullName, email: form.email, phone: form.phone }, form.password);
      navigation.replace('VerifyEmail');
    } catch (error) {
      setErrors({ password: messageOf(error) });
    } finally {
      setBusy(false);
    }
  };

  const continueWith = async (provider: 'Google' | 'Apple') => {
    setBusy(true);
    try {
      await oauth(provider);
      navigation.replace('Main');
    } catch (error) {
      Alert.alert(`${provider} login failed`, messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Text style={s.h1}>Create your account</Text>
        <Text style={[s.sub, { marginBottom: 22 }]}>Your account will be stored in VoicePilot-DB.</Text>
        <View style={{ gap: 14 }}>
          <Field label="Full name" value={form.fullName} onChangeText={(value) => setForm({ ...form, fullName: value })} error={errors.fullName} />
          <Field label="Email address" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(value) => setForm({ ...form, email: value })} error={errors.email} />
          <Field label="Phone number" keyboardType="phone-pad" value={form.phone} onChangeText={(value) => setForm({ ...form, phone: value })} error={errors.phone} />
          <Field label="Password" secureTextEntry value={form.password} onChangeText={(value) => setForm({ ...form, password: value })} error={errors.password} />
          <Button title={busy ? 'Creating account…' : 'Create account'} onPress={submit} disabled={busy} />
          <Text style={[s.small, { textAlign: 'center' }]}>or continue with the MVP OAuth adapter</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Google" variant="secondary" onPress={() => continueWith('Google')} disabled={busy} /></View>
            <View style={{ flex: 1 }}><Button title="Apple" variant="secondary" onPress={() => continueWith('Apple')} disabled={busy} /></View>
          </View>
          <Button title="Already registered? Log in" variant="ghost" onPress={() => navigation.navigate('Login')} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

export function LoginScreen({ navigation }: P<'Login'>) {
  const { login, oauth } = useAuth();
  const [email, setEmail] = useState('demo@voicepilot.com');
  const [password, setPassword] = useState('VoicePilot1!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!validEmail(email) || !password) {
      setError('Enter a valid email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigation.replace('Main');
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  };

  const continueWith = async (provider: 'Google' | 'Apple') => {
    setBusy(true);
    try {
      await oauth(provider);
      navigation.replace('Main');
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text style={s.h1}>Welcome back</Text>
      <Text style={[s.sub, { marginBottom: 24 }]}>Log in to your database-backed account.</Text>
      <View style={{ gap: 14 }}>
        <Field label="Email address" value={email} autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} />
        <Field label="Password" value={password} secureTextEntry onChangeText={setPassword} error={error} />
        <Button title={busy ? 'Connecting…' : 'Log in'} onPress={submit} disabled={busy} />
        <Button title="Log in with phone OTP" variant="secondary" onPress={() => navigation.navigate('PhoneOtp')} disabled={busy} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Button title="Google" variant="secondary" onPress={() => continueWith('Google')} disabled={busy} /></View>
          <View style={{ flex: 1 }}><Button title="Apple" variant="secondary" onPress={() => continueWith('Apple')} disabled={busy} /></View>
        </View>
      </View>
    </Screen>
  );
}

export function VerifyEmailScreen({ navigation }: P<'VerifyEmail'>) {
  const { user, verify, resendVerification, logout } = useAuth();
  const [code, setCode] = useState('123456');
  const [message, setMessage] = useState('Development verification code: 123456');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await verify(code);
      navigation.replace('Main');
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, alignItems: 'center' }}>
        <Text style={{ fontSize: 56 }}>✉️</Text>
        <Text style={[s.h1, { textAlign: 'center', marginTop: 18 }]}>Verify your email</Text>
        <Text style={[s.sub, { textAlign: 'center', marginVertical: 12 }]}>
          Enter the code for {user?.email}. Full app access stays locked until verification.
        </Text>
        <View style={{ width: '100%', gap: 12 }}>
          <Field label="6-digit verification code" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} />
          <Text style={{ color: colors.green, textAlign: 'center' }}>{message}</Text>
          <Button title={busy ? 'Verifying…' : 'Verify email'} onPress={submit} disabled={busy} />
          <Button title="Resend verification code" variant="secondary" onPress={async () => {
            try {
              const devCode = await resendVerification();
              setMessage(`Verification code created. Development code: ${devCode}`);
            } catch (error) {
              setMessage(messageOf(error));
            }
          }} />
          <Button title="Back to login" variant="ghost" onPress={async () => {
            await logout();
            navigation.replace('Login');
          }} />
        </View>
      </View>
    </Screen>
  );
}

export function PhoneOtpScreen({ navigation }: P<'PhoneOtp'>) {
  const { requestOtp, verifyOtp } = useAuth();
  const [phone, setPhone] = useState('+1 613-555-1234');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setMessage('');
    try {
      if (!sent) {
        const devCode = await requestOtp(phone);
        setSent(true);
        setCode(devCode === 'sent' ? '' : devCode);
        setMessage(`OTP created. Development code: ${devCode}`);
      } else {
        await verifyOtp(phone, code);
        navigation.replace('Main');
      }
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text style={s.h1}>Phone verification</Text>
      <Text style={[s.sub, { marginBottom: 24 }]}>The demo account uses +1 613-555-1234 and code 123456.</Text>
      <View style={{ gap: 14 }}>
        <Field label="Phone number" value={phone} keyboardType="phone-pad" onChangeText={setPhone} />
        {sent && <Field label="6-digit code" value={code} keyboardType="number-pad" maxLength={6} onChangeText={setCode} />}
        {!!message && <Text style={{ color: message.includes('Cannot') ? colors.red : colors.green }}>{message}</Text>}
        <Button title={busy ? 'Please wait…' : sent ? 'Verify code' : 'Send code'} onPress={submit} disabled={busy} />
      </View>
    </Screen>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LearningColors as C } from '@/constants/learning-theme';
import { useAuth } from '@/context/AuthContext';
import { ApiError, apiRequest, getToken, type AuthUser } from '@/services/api';

type Mode = 'profile' | 'settings';

export default function AccountScreen({ mode }: { mode: Mode }) {
  const { user, status, error, signOut, refreshSession } = useAuth();
  const [username, setUsername] = useState('');
  const [dirty, setDirty] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  const focused = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => {
      focused.current = false;
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswords(false);
    };
  }, []));

  useEffect(() => {
    if (!dirty) setUsername(user?.username || '');
  }, [user?.username, dirty]);

  function report(text: string, isError = false) {
    if (!mounted.current) return;
    setMessage(text);
    setFailed(isError);
  }

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    report('');
    try {
      await action();
    } catch (caught) {
      report(caught instanceof Error ? caught.message : 'Please try again.', true);
      if (caught instanceof ApiError && caught.status === 401) {
        await refreshSession();
      }
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function back() {
    if (pending.current) return;
    if (router.canGoBack()) router.back();
    else router.replace('/mary/dashboard');
  }

  async function logout() {
    await run(async () => {
      await signOut();
      if (mounted.current && focused.current) router.replace('/cindy/login');
    });
  }

  async function saveUsername() {
    if (!user || pending.current) return;
    const trimmed = username.trim();
    if (trimmed.length < 3 || trimmed.length > 50) {
      report('Username must contain 3 to 50 characters.', true);
      return;
    }
    if (trimmed === user.username) {
      setDirty(false);
      report('Your username has not changed.');
      return;
    }
    const accountId = user._id;
    await run(async () => {
      const result = await apiRequest<{ user: AuthUser }>('/users/me', {
        method: 'PATCH', authenticated: true,
        body: JSON.stringify({ username: trimmed }),
      });
      if (!result?.user || result.user._id !== accountId || result.user.username !== trimmed) {
        throw new Error('The server did not confirm your username. Reload your account before retrying.');
      }
      // Refresh the shared account so the dashboard greeting changes too.
      await refreshSession();
      if (mounted.current) setDirty(false);
      report('Username saved. Use your new username next time you sign in.');
    });
  }

  async function changePassword() {
    if (pending.current) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      report('Complete all three password fields.', true);
      return;
    }
    if (Array.from(newPassword).length < 15) {
      report('Use at least 15 characters for your new password.', true);
      return;
    }
    if (newPassword !== confirmPassword) {
      report('The new passwords do not match.', true);
      return;
    }
    if (newPassword === currentPassword) {
      report('Choose a password different from your current password.', true);
      return;
    }
    await run(async () => {
      const requestToken = await getToken();
      const result = await apiRequest<{ passwordChanged: boolean }>('/users/password', {
        method: 'POST', authenticated: true,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (result?.passwordChanged !== true) {
        throw new Error('The server did not confirm the password change. Try signing in before retrying.');
      }
      // A delayed response must not log out a newer login session.
      if ((await getToken()) !== requestToken) {
        report('Password changed for the previous session.');
        return;
      }
      if (mounted.current) {
        setPasswordChanged(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowPasswords(false);
      }
      // The backend already invalidated the old tokens. Clear this device too.
      await signOut();
    });
  }

  function button(label: string, action: () => void, secondary = false, disabled = busy) {
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ disabled }}
        disabled={disabled} onPress={action}
        style={[secondary ? styles.secondary : styles.primary, disabled && styles.disabled]}>
        <Text style={secondary ? styles.link : styles.primaryText}>{label}</Text>
      </Pressable>
    );
  }

  function notice() {
    if (!message) return null;
    return <Text accessibilityLiveRegion="polite"
      style={[styles.notice, failed && styles.error]}>{message}</Text>;
  }

  if (status === 'signedOut' && !passwordChanged) return <Redirect href="/cindy/login" />;
  const date = user?.createdAt ? new Date(user.createdAt) : null;
  const joined = date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : 'Unavailable';

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !busy }} />
      <KeyboardAvoidingView style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.page}>
            {!passwordChanged && (
              <Pressable accessibilityRole="button" disabled={busy} onPress={back}
                style={[styles.back, busy && styles.disabled]}>
                <Text style={styles.link}>← Back</Text>
              </Pressable>
            )}
            <Text style={styles.heading}>{mode === 'profile' ? 'My Profile' : 'Settings'}</Text>

            {passwordChanged ? (
              <View style={styles.card}>
                <Text style={styles.title}>Password changed</Text>
                <Text style={styles.help}>Sign in again using your new password.</Text>
                {notice()}
                {button(busy ? 'Please wait…' : 'Go to sign in', () => void logout())}
              </View>
            ) : status === 'loading' ? (
              <View style={styles.card}>
                <ActivityIndicator size="large" color={C.primary} />
                <Text style={styles.help}>Loading your account…</Text>
              </View>
            ) : status === 'error' || !user ? (
              <View style={styles.card}>
                <Text style={styles.title}>Unable to load your account</Text>
                <Text style={styles.help}>{error || 'Please try again.'}</Text>
                {notice()}
                {button(busy ? 'Please wait…' : 'Try again', () => void run(refreshSession))}
                {button('Log out', () => void logout(), true)}
              </View>
            ) : mode === 'profile' ? (
              <>
                <View style={styles.card}>
                  <View style={styles.avatar}><Text style={styles.initial}>
                    {Array.from(user.username)[0]?.toUpperCase() || '?'}
                  </Text></View>
                  <Text style={styles.title}>{user.username}</Text>
                  <Text style={styles.label}>Username</Text>
                  <TextInput accessibilityLabel="Username" value={username}
                    onChangeText={(value) => { setUsername(value); setDirty(true); }}
                    editable={!busy} autoCapitalize="none" autoCorrect={false}
                    autoComplete="username" maxLength={50} returnKeyType="done"
                    onSubmitEditing={() => void saveUsername()} style={styles.input} />
                  <Text style={styles.help}>Use 3–50 characters. This is also your sign-in username.</Text>
                  {notice()}
                  {button(busy ? 'Please wait…' : 'Save username', () => void saveUsername(), false,
                    busy || !dirty || username.trim() === user.username)}
                  {dirty && button('Cancel edit', () => { setDirty(false); report(''); }, true)}
                  <Text style={styles.label}>Email</Text>
                  <Text selectable style={styles.value}>{user.email}</Text>
                  <Text style={styles.label}>Joined</Text>
                  <Text style={styles.value}>{joined}</Text>
                </View>
                {button('Settings', () => router.push('/cindy/settings'), true)}
                {button('Log out', () => void logout(), true)}
              </>
            ) : (
              <>
                <View style={styles.card}>
                  <Text style={styles.title}>Change password</Text>
                  <Text style={styles.help}>After saving, sign in again on your devices with the new password.</Text>
                  <Text style={styles.label}>Current password</Text>
                  <TextInput accessibilityLabel="Current password" value={currentPassword}
                    onChangeText={setCurrentPassword} editable={!busy} secureTextEntry={!showPasswords}
                    autoCapitalize="none" autoCorrect={false} autoComplete="current-password"
                    style={styles.input} />
                  <Text style={styles.label}>New password</Text>
                  <TextInput accessibilityLabel="New password" value={newPassword}
                    onChangeText={setNewPassword} editable={!busy} secureTextEntry={!showPasswords}
                    autoCapitalize="none" autoCorrect={false} autoComplete="new-password"
                    style={styles.input} />
                  <Text style={styles.label}>Confirm new password</Text>
                  <TextInput accessibilityLabel="Confirm new password" value={confirmPassword}
                    onChangeText={setConfirmPassword} editable={!busy} secureTextEntry={!showPasswords}
                    autoCapitalize="none" autoCorrect={false} autoComplete="new-password"
                    returnKeyType="done" onSubmitEditing={() => void changePassword()}
                    style={styles.input} />
                  {button(showPasswords ? 'Hide passwords' : 'Show passwords',
                    () => setShowPasswords((value) => !value), true)}
                  <Text style={styles.help}>Use at least 15 characters. A few memorable words work well. Very long passwords or some emoji combinations may exceed the size limit.</Text>
                  {notice()}
                  {button(busy ? 'Please wait…' : 'Change password', () => void changePassword())}
                </View>
                {button('My Profile', () => router.push('/cindy/profile'), true)}
                {button('Log out', () => void logout(), true)}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  content: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  page: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  back: { alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: 18,
    justifyContent: 'center', backgroundColor: C.blue, borderRadius: 18, marginBottom: 24 },
  heading: { color: C.text, fontSize: 30, fontWeight: '800', textAlign: 'center', marginBottom: 24 },
  card: { backgroundColor: C.white, borderRadius: 26, padding: 22,
    borderWidth: 2, borderColor: C.blue, marginBottom: 16 },
  avatar: { width: 76, height: 76, borderRadius: 38, alignSelf: 'center',
    backgroundColor: C.blue, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  initial: { color: C.primary, fontSize: 34, fontWeight: '800' },
  title: { color: C.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  label: { color: C.text, fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  value: { color: C.text, fontSize: 16, lineHeight: 24 },
  input: { minHeight: 54, borderWidth: 2, borderColor: C.blue, borderRadius: 16,
    backgroundColor: C.background, color: C.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12 },
  help: { color: C.textSecondary, fontSize: 14, lineHeight: 21, marginVertical: 14 },
  primary: { minHeight: 54, backgroundColor: C.primary, borderRadius: 18,
    padding: 16, justifyContent: 'center', alignItems: 'center' },
  primaryText: { color: C.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondary: { minHeight: 48, backgroundColor: C.blue, borderRadius: 16,
    marginTop: 12, padding: 12, alignItems: 'center', justifyContent: 'center' },
  link: { color: C.primary, fontSize: 16, fontWeight: '700' },
  notice: { backgroundColor: C.blue, color: C.text, padding: 14, borderRadius: 14,
    marginVertical: 14, lineHeight: 22 },
  error: { backgroundColor: C.pink },
  disabled: { opacity: 0.55 },
});

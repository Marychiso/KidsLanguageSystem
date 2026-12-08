import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LearningColors as C } from '@/constants/learning-theme';
import AnimatedAlphabet from '@/components/animated-alphabet';
import {
  apiRequest,
  type AuthResponse,
} from '@/services/api';

function utf8ByteLength(value: string): number {
  let bytes = 0;

  for (const character of value) {
    const code = character.codePointAt(0)!;

    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code <= 0xffff) {
      bytes += 3;
    } else {
      bytes += 4;
    }
  }

  return bytes;
}

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const requestInProgress = useRef(false);
  const fieldsDisabled = isLoading || success;

  function clearMessage() {
    setMessage('');
  }

  async function handleRegister() {
    if (requestInProgress.current || success) {
      return;
    }

    clearMessage();

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanUsername || !cleanEmail || !password || !confirmPassword) {
      setMessage('Please fill in every field.');
      return;
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 50) {
      setMessage('Your username must contain 3 to 50 characters.');
      return;
    }

    if (
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setMessage('Please enter a valid email address.');
      return;
    }

    if (Array.from(password).length < 15) {
      setMessage(
        'Use at least 15 characters for your password. Try a memorable phrase.'
      );
      return;
    }

    if (utf8ByteLength(password) > 72) {
      setMessage(
        'Your password is too long. Shorten it while keeping at least 15 characters.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Your passwords do not match.');
      return;
    }

    requestInProgress.current = true;
    setIsLoading(true);

    try {
      const result = await apiRequest<AuthResponse>('/users/register', {
        method: 'POST',
        body: JSON.stringify({
          username: cleanUsername,
          email: cleanEmail,
          password,
        }),
      });

      if (
        !result ||
        !result.user ||
        typeof result.user._id !== 'string'
      ) {
        throw new Error(
          'We could not confirm registration. Try signing in before creating the account again.'
        );
      }

      // Registration is complete. The learner signs in on the next screen.
      // We do not store the registration token or the password here.
      setUsername(cleanUsername);
      setEmail(cleanEmail);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setSuccess(true);
      setMessage(
        `Account created! Sign in using your username: ${cleanUsername}`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.'
      );
    } finally {
      requestInProgress.current = false;
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.panel}>
            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              accessibilityState={{ disabled: isLoading }}
              onPress={() => router.replace('/cindy/welcome')}
              style={[
                styles.backButton,
                isLoading && styles.disabled,
              ]}
            >
              <Text style={styles.linkText}>← Back</Text>
            </Pressable>

            <AnimatedAlphabet />

            <Text style={styles.heading}>Join the fun!</Text>

            <View style={styles.formCard}>
              <Text style={styles.label}>Username</Text>

              <TextInput
                accessibilityLabel="Username"
                style={styles.input}
                value={username}
                onChangeText={(value) => {
                  setUsername(value);
                  clearMessage();
                }}
                placeholder="Choose a username"
                placeholderTextColor={C.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username-new"
                maxLength={50}
                editable={!fieldsDisabled}
              />

              <Text style={styles.label}>Email</Text>

              <TextInput
                accessibilityLabel="Email"
                style={styles.input}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  clearMessage();
                }}
                placeholder="Enter your email"
                placeholderTextColor={C.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                maxLength={254}
                editable={!fieldsDisabled}
              />

              <Text style={styles.label}>Password</Text>

              <View style={styles.passwordRow}>
                <TextInput
                  accessibilityLabel="Password"
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearMessage();
                  }}
                  placeholder="At least 15 characters"
                  placeholderTextColor={C.textSecondary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  editable={!fieldsDisabled}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide passwords' : 'Show passwords'
                  }
                  disabled={fieldsDisabled}
                  accessibilityState={{ disabled: fieldsDisabled }}
                  onPress={() => setShowPassword((value) => !value)}
                  style={styles.showButton}
                >
                  <Text style={styles.linkText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Confirm password</Text>

              <TextInput
                accessibilityLabel="Confirm password"
                style={styles.input}
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  clearMessage();
                }}
                placeholder="Enter your password again"
                placeholderTextColor={C.textSecondary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                returnKeyType="done"
                editable={!fieldsDisabled}
                onSubmitEditing={() => {
                  void handleRegister();
                }}
              />

              {!!message && (
                <View
                  style={[
                    styles.messageBox,
                    { backgroundColor: success ? C.green : C.pink },
                  ]}
                >
                  <Text
                    accessibilityLiveRegion="polite"
                    style={styles.messageText}
                  >
                    {message}
                  </Text>
                </View>
              )}

              {success ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/cindy/login')}
                  style={({ pressed }) => [
                    styles.button,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.buttonText}>Go to sign in →</Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    isLoading ? 'Creating account' : 'Create account'
                  }
                  accessibilityState={{
                    disabled: isLoading,
                    busy: isLoading,
                  }}
                  disabled={isLoading}
                  onPress={() => {
                    void handleRegister();
                  }}
                  style={({ pressed }) => [
                    styles.button,
                    pressed && !isLoading && styles.pressed,
                    isLoading && styles.disabled,
                  ]}
                >
                  {isLoading && (
                    <ActivityIndicator
                      size="small"
                      color={C.white}
                      style={styles.spinner}
                    />
                  )}

                  <Text style={styles.buttonText}>
                    {isLoading ? 'Creating account…' : 'Create account →'}
                  </Text>
                </Pressable>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              accessibilityState={{ disabled: isLoading }}
              onPress={() => router.replace('/cindy/login')}
              style={[
                styles.signInButton,
                isLoading && styles.disabled,
              ]}
            >
              <Text style={styles.footerText}>
                Already have an account?{' '}
                <Text style={styles.linkText}>Sign in</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: C.blue,
    marginBottom: 8,
  },
  heading: {
    fontSize: 32,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  formCard: {
    backgroundColor: C.white,
    borderRadius: 28,
    padding: 22,
    borderWidth: 2,
    borderColor: C.blue,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
    marginBottom: 10,
  },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderColor: C.blue,
    backgroundColor: C.background,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: C.text,
    marginBottom: 20,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    borderWidth: 2,
    borderColor: C.blue,
    backgroundColor: C.background,
    borderRadius: 18,
    marginBottom: 20,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: C.text,
  },
  showButton: {
    minHeight: 48,
    minWidth: 64,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkText: {
    color: C.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  messageBox: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  messageText: {
    color: C.text,
    fontSize: 14,
    lineHeight: 21,
  },
  button: {
    minHeight: 56,
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  spinner: {
    marginRight: 10,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: C.white,
    fontSize: 18,
    fontWeight: '700',
  },
  signInButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
  footerText: {
    color: C.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
});
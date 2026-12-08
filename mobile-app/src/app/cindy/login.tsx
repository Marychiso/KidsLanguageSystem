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
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const { signIn } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<
    'username' | 'password' | null
  >(null);

  const requestInProgress = useRef(false);

  function clearMessage() {
    setMessage('');
  }

  async function handleLogin() {
    if (requestInProgress.current) {
      return;
    }

    clearMessage();

    if (!username.trim() || !password) {
      setMessage('Please enter your username and password.');
      return;
    }

    requestInProgress.current = true;
    setIsLoading(true);

    try {
      await signIn(username.trim(), password);
      setPassword('');
      router.replace('/mary/dashboard');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.'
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
              <Text style={styles.backText}>← Back</Text>
            </Pressable>

            <AnimatedAlphabet />

            <Text style={styles.heading}>Hello again!</Text>

            <View style={styles.formCard}>
              <Text style={styles.label}>Username</Text>

              <TextInput
                accessibilityLabel="Username"
                style={[
                  styles.input,
                  focusedField === 'username' && styles.focusedInput,
                ]}
                value={username}
                onChangeText={(value) => {
                  setUsername(value);
                  clearMessage();
                }}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
                placeholder="Enter your username"
                placeholderTextColor={C.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                editable={!isLoading}
              />

              <Text style={styles.label}>Password</Text>

              <View
                style={[
                  styles.passwordRow,
                  focusedField === 'password' && styles.focusedInput,
                ]}
              >
                <TextInput
                  accessibilityLabel="Password"
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearMessage();
                  }}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your password"
                  placeholderTextColor={C.textSecondary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  returnKeyType="go"
                  editable={!isLoading}
                  onSubmitEditing={() => {
                    void handleLogin();
                  }}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  onPress={() => setShowPassword((value) => !value)}
                  style={styles.showButton}
                >
                  <Text style={styles.linkText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>

              {!!message && (
                <View style={styles.messageBox}>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={styles.messageText}
                  >
                    {message}
                  </Text>
                </View>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isLoading ? 'Signing in' : 'Sign in'
                }
                accessibilityState={{
                  disabled: isLoading,
                  busy: isLoading,
                }}
                disabled={isLoading}
                onPress={() => {
                  void handleLogin();
                }}
                style={({ pressed }) => [
                  styles.loginButton,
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

                <Text style={styles.loginButtonText}>
                  {isLoading ? 'Signing in…' : 'Sign in →'}
                </Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              accessibilityState={{ disabled: isLoading }}
              onPress={() => router.replace('/cindy/register')}
              style={[
                styles.registerButton,
                isLoading && styles.disabled,
              ]}
            >
              <Text style={styles.footerText}>
                New here?{' '}
                <Text style={styles.linkText}>Create an account</Text>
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
    justifyContent: 'center',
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
  backText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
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
  focusedInput: {
    borderColor: C.primary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    borderWidth: 2,
    borderColor: C.blue,
    backgroundColor: C.background,
    borderRadius: 18,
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
    marginTop: 16,
    backgroundColor: C.pink,
  },
  messageText: {
    color: C.text,
    fontSize: 14,
    lineHeight: 21,
  },
  loginButton: {
    minHeight: 56,
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginTop: 24,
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
  loginButtonText: {
    color: C.white,
    fontSize: 18,
    fontWeight: '700',
  },
  registerButton: {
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
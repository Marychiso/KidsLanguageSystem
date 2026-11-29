import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import TurkishAlphabetGame from '@/components/languages/turkish/games/TurkishAlphabetGame';
import { LearningColors as C } from '@/constants/learning-theme';

export default function TurkishAlphabetGameScreen() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: {
          language: 'turkish',
          activity: 'games',
        },
      });
    }
  }

  if (ready) {
    return <TurkishAlphabetGame />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={styles.back}
      >
        <Text style={styles.backText}>← Geri</Text>
      </Pressable>

      <View style={styles.loading}>
        <Text style={styles.illustration}>🚂 🔤</Text>

        <ActivityIndicator
          size="large"
          color={C.primary}
          accessibilityLabel="Alfabe oyunu yükleniyor"
        />

        <Text style={styles.message}>Alfabe treni hazırlanıyor…</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
    backgroundColor: C.background,
  },
  back: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: C.lavender,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.primary,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
  illustration: {
    fontSize: 38,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    fontWeight: '600',
    color: C.textSecondary,
    textAlign: 'center',
  },
});
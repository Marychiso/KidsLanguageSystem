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

import MandarinFruitGame from '@/components/languages/chinese/games/MandarinFruitGame';
import { LearningColors as C } from '@/constants/learning-theme';

export default function MandarinFruitGameScreen() {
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
          language: 'chinese',
          activity: 'games',
        },
      });
    }
  }

  if (ready) {
    return <MandarinFruitGame />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={styles.back}
      >
        <Text style={styles.backText}>← 返回</Text>
      </Pressable>

      <View style={styles.loading}>
        <Text style={styles.fruits}>🍎 🍌 🍓 🍉</Text>

        <ActivityIndicator
          size="large"
          color={C.primary}
          accessibilityLabel="正在加载水果游戏"
        />

        <Text style={styles.message}>
          正在准备水果篮子……
        </Text>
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
  fruits: {
    fontSize: 36,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    fontWeight: '600',
    color: C.textSecondary,
    textAlign: 'center',
  },
});
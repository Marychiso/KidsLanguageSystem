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

import MandarinAnimalGame from '@/components/languages/chinese/games/MandarinAnimalGame';
import { LearningColors as C } from '@/constants/learning-theme';

export default function ChineseAnimalGameScreen() {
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
    return <MandarinAnimalGame />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={styles.backButton}
      >
        <Text style={styles.backText}>← 返回</Text>
      </Pressable>

      <View style={styles.loading}>
        <Text style={styles.animals}>🐶 🐱 🐮 🐦</Text>

        <ActivityIndicator
          size="large"
          color={C.primary}
          accessibilityLabel="正在加载动物游戏"
        />

        <Text style={styles.message}>正在准备花园……</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
    padding: 16,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 46,
    paddingHorizontal: 16,
    justifyContent: 'center',
    backgroundColor: C.blue,
    borderRadius: 16,
  },
  backText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
  animals: {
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
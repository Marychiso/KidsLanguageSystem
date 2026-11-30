import React from 'react';
import { Stack } from 'expo-router';
import SwahiliAlphabetLesson from '@/components/languages/swahili/lessons/SwahiliAlphabetLesson';

export default function SwahiliAlphabetScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SwahiliAlphabetLesson />
    </>
  );
}

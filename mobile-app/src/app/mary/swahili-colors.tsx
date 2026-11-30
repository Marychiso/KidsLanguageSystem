import React from 'react';
import { Stack } from 'expo-router';
import SwahiliColorsLesson from '@/components/languages/swahili/lessons/SwahiliColorsLesson';

export default function SwahiliColorsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SwahiliColorsLesson />
    </>
  );
}

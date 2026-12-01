import React from 'react';
import { Stack } from 'expo-router';
import RussianColorsLesson from '@/components/languages/russian/lessons/RussianColorsLesson';

export default function RussianColorsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianColorsLesson />
    </>
  );
}

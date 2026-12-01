import React from 'react';
import { Stack } from 'expo-router';
import RussianFruitsLesson from '@/components/languages/russian/lessons/RussianFruitsLesson';

export default function RussianFruitsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianFruitsLesson />
    </>
  );
}

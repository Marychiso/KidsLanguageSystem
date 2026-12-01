import React from 'react';
import { Stack } from 'expo-router';
import RussianShapesLesson from '@/components/languages/russian/lessons/RussianShapesLesson';

export default function RussianShapesScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianShapesLesson />
    </>
  );
}

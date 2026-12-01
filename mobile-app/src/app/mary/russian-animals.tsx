import React from 'react';
import { Stack } from 'expo-router';
import RussianAnimalsLesson from '@/components/languages/russian/lessons/RussianAnimalsLesson';

export default function RussianAnimalsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianAnimalsLesson />
    </>
  );
}

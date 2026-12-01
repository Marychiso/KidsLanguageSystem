import React from 'react';
import { Stack } from 'expo-router';
import RussianAlphabetLesson from '@/components/languages/russian/lessons/RussianAlphabetLesson';

export default function RussianAlphabetScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianAlphabetLesson />
    </>
  );
}

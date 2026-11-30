import React from 'react';
import { Stack } from 'expo-router';
import SwahiliFruitsLesson from '@/components/languages/swahili/lessons/SwahiliFruitsLesson';

export default function SwahiliFruitsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SwahiliFruitsLesson />
    </>
  );
}

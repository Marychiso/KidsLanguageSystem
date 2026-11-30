import React from 'react';
import { Stack } from 'expo-router';
import SwahiliAnimalsLesson from '@/components/languages/swahili/lessons/SwahiliAnimalsLesson';

export default function SwahiliAnimalsScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SwahiliAnimalsLesson />
    </>
  );
}

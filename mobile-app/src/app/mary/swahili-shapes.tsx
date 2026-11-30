import React from 'react';
import { Stack } from 'expo-router';
import SwahiliShapesLesson from '@/components/languages/swahili/lessons/SwahiliShapesLesson';

export default function SwahiliShapesScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SwahiliShapesLesson />
    </>
  );
}

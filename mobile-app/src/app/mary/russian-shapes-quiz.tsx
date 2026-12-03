
import React from 'react';
import { Stack, router } from 'expo-router';

import RussianShapesQuiz from '@/components/languages/russian/quizzes/RussianShapesQuiz';

export default function RussianShapesQuizScreen() {
  function handleExit() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: {
          language: 'russian',
          activity: 'quizzes',
        },
      });
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <RussianShapesQuiz onExit={handleExit} />
    </>
  );
}

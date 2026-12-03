
import React from 'react';
import { Stack, router } from 'expo-router';

import RussianColorsQuiz from '@/components/languages/russian/quizzes/RussianColorsQuiz';

export default function RussianColorsQuizScreen() {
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
      <RussianColorsQuiz onExit={handleExit} />
    </>
  );
}

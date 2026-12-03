
import React from 'react';
import { Stack, router } from 'expo-router';

import RussianFruitsQuiz from '@/components/languages/russian/quizzes/RussianFruitsQuiz';

export default function RussianFruitsQuizScreen() {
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
      <RussianFruitsQuiz onExit={handleExit} />
    </>
  );
}

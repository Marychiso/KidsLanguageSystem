
import React from 'react';
import { Stack, router } from 'expo-router';

import RussianAnimalsQuiz from '@/components/languages/russian/quizzes/RussianAnimalsQuiz';

export default function RussianAnimalsQuizScreen() {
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
      <RussianAnimalsQuiz onExit={handleExit} />
    </>
  );
}

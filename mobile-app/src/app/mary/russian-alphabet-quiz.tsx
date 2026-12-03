
import React from 'react';
import { Stack, router } from 'expo-router';

import RussianAlphabetQuiz from '@/components/languages/russian/quizzes/RussianAlphabetQuiz';

export default function RussianAlphabetQuizScreen() {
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
      <RussianAlphabetQuiz onExit={handleExit} />
    </>
  );
}

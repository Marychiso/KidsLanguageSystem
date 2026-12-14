
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';

import { apiRequest } from '@/services/api';
import { completeQuiz } from '@/services/progress';

type Question = {
  level: number;
  prompt: string;
  spokenPrompt: string;
  choices: readonly string[];
  correct: string;
};

type QuizRecord = {
  _id: string;
  title: string;
  category: string;
};

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const QUESTIONS: readonly Question[] = [
  { level: 1, prompt: 'Which shape is “Círculo”?', spokenPrompt: 'Busca el círculo.', choices: ['■ Square', '● Circle', '▲ Triangle', '★ Star'], correct: '● Circle' },
  { level: 1, prompt: 'Which shape is “Triángulo”?', spokenPrompt: 'Busca el triángulo.', choices: ['♥ Heart', '◆ Rhombus', '▲ Triangle', '⬢ Hexagon'], correct: '▲ Triangle' },
  { level: 1, prompt: 'Which shape is “Estrella”?', spokenPrompt: 'Busca la estrella.', choices: ['★ Star', '● Circle', '■ Square', '⬟ Pentagon'], correct: '★ Star' },
  { level: 1, prompt: 'Which shape is “Corazón”?', spokenPrompt: 'Busca el corazón.', choices: ['⬭ Oval', '▭ Rectangle', '♥ Heart', '◆ Rhombus'], correct: '♥ Heart' },
  { level: 1, prompt: 'Which shape is “Hexágono”?', spokenPrompt: 'Busca el hexágono.', choices: ['⬟ Pentagon', '⬢ Hexagon', '▲ Triangle', '■ Square'], correct: '⬢ Hexagon' },

  { level: 2, prompt: 'What is “square” in Spanish?', spokenPrompt: 'Elige la palabra en español para square.', choices: ['Rectángulo', 'Rombo', 'Cuadrado', 'Círculo'], correct: 'Cuadrado' },
  { level: 2, prompt: 'What is “rectangle” in Spanish?', spokenPrompt: 'Elige la palabra en español para rectangle.', choices: ['Rectángulo', 'Pentágono', 'Triángulo', 'Óvalo'], correct: 'Rectángulo' },
  { level: 2, prompt: 'What is “oval” in Spanish?', spokenPrompt: 'Elige la palabra en español para oval.', choices: ['Estrella', 'Corazón', 'Círculo', 'Óvalo'], correct: 'Óvalo' },
  { level: 2, prompt: 'What is “rhombus” in Spanish?', spokenPrompt: 'Elige la palabra en español para rhombus.', choices: ['Cuadrado', 'Rombo', 'Hexágono', 'Rectángulo'], correct: 'Rombo' },
  { level: 2, prompt: 'What is “pentagon” in Spanish?', spokenPrompt: 'Elige la palabra en español para pentagon.', choices: ['Hexágono', 'Triángulo', 'Pentágono', 'Óvalo'], correct: 'Pentágono' },

  { level: 3, prompt: '“El triángulo tiene tres lados.” Which shape has three sides?', spokenPrompt: 'El triángulo tiene tres lados. ¿Qué forma tiene tres lados?', choices: ['■ Cuadrado', '⬟ Pentágono', '▲ Triángulo', '⬢ Hexágono'], correct: '▲ Triángulo' },
  { level: 3, prompt: '“La estrella tiene cinco puntas.” Which shape has five points?', spokenPrompt: 'La estrella tiene cinco puntas. ¿Qué forma tiene cinco puntas?', choices: ['★ Estrella', '◆ Rombo', '♥ Corazón', '● Círculo'], correct: '★ Estrella' },
  { level: 3, prompt: '“El hexágono tiene seis lados.” Which shape has six sides?', spokenPrompt: 'El hexágono tiene seis lados. ¿Qué forma tiene seis lados?', choices: ['▲ Triángulo', '⬢ Hexágono', '⬟ Pentágono', '■ Cuadrado'], correct: '⬢ Hexágono' },
  { level: 3, prompt: '“El óvalo es alargado.” Which shape is elongated?', spokenPrompt: 'El óvalo es alargado. ¿Qué forma es alargada?', choices: ['● Círculo', '■ Cuadrado', '♥ Corazón', '⬭ Óvalo'], correct: '⬭ Óvalo' },
  { level: 3, prompt: '“El pentágono tiene cinco lados.” Which shape has five sides?', spokenPrompt: 'El pentágono tiene cinco lados. ¿Qué forma tiene cinco lados?', choices: ['⬢ Hexágono', '⬟ Pentágono', '▲ Triángulo', '◆ Rombo'], correct: '⬟ Pentágono' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

const LEVEL_NAMES = [
  'Recognize the shapes',
  'Spanish shape names',
  'Shape challenge',
];

const SHAPE_SYMBOLS: Record<string, string> = {
  'Círculo': '●',
  'Cuadrado': '■',
  'Triángulo': '▲',
  'Rectángulo': '▭',
  'Estrella': '★',
  'Corazón': '♥',
  'Óvalo': '⬭',
  'Rombo': '◆',
  'Pentágono': '⬟',
  'Hexágono': '⬢',
};

function getCorrectShapeSymbol(answer: string): string {
  const leadingSymbol = answer.split(' ')[0];

  if (Object.values(SHAPE_SYMBOLS).includes(leadingSymbol)) {
    return leadingSymbol;
  }

  return SHAPE_SYMBOLS[answer] ?? '🧩';
}

const SPANISH_LANGUAGE_ID = '6b183363ca12cb526a8d6a6a';

export default function SpanishShapesQuiz() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState('');

  const runId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mountedRef = useRef(true);
  const savingRef = useRef(false);
  const savedRef = useRef(false);

  const question = QUESTIONS[index];

  const clearNarration = useCallback(() => {
    runId.current += 1;

    if (timer.current) clearTimeout(timer.current);

    timer.current = null;
    void Speech.stop();
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearNarration();
    };
  }, [clearNarration]);

  const speak = useCallback((words: string, onDone?: () => void) => {
    clearNarration();

    const id = runId.current;

    if (!soundOn) {
      if (onDone) {
        timer.current = setTimeout(() => {
          if (runId.current === id) onDone();
        }, 1050);
      }
      return;
    }

    timer.current = setTimeout(() => {
      if (runId.current !== id) return;

      Speech.speak(words, {
        language: 'es-ES',
        rate: 0.76,
        pitch: 1,
        onDone: () => {
          if (runId.current !== id || !onDone) return;

          timer.current = setTimeout(() => {
            if (runId.current === id) onDone();
          }, 750);
        },
        onError: () => {
          if (runId.current !== id || !onDone) return;

          timer.current = setTimeout(() => {
            if (runId.current === id) onDone();
          }, 1100);
        },
      });
    }, 350);
  }, [clearNarration, soundOn]);

  useEffect(() => {
    if (!finished) speak(question.spokenPrompt);

    return () => clearNarration();
  }, [index, finished, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Retrieve the Spanish Shapes Quiz record from MongoDB.
  const findQuiz = async (): Promise<QuizRecord> => {
    const response = await apiRequest<unknown>(
      `/quizzes/language/${SPANISH_LANGUAGE_ID}`
    );

    const records = Array.isArray(response)
      ? response
      : response &&
          typeof response === 'object' &&
          'value' in response &&
          Array.isArray(response.value)
        ? response.value
        : [];

    const matches = records.filter(
      (item: any) =>
        item &&
        typeof item.category === 'string' &&
        item.category.toLowerCase() === 'shapes'
    );

    if (matches.length !== 1) {
      throw new Error(
        'Spanish Shapes Quiz could not be uniquely identified in the backend.'
      );
    }

    const quiz = matches[0];

    if (
      typeof quiz._id !== 'string' ||
      typeof quiz.title !== 'string' ||
      !quiz.title.trim()
    ) {
      throw new Error(
        'Spanish Shapes Quiz has incomplete backend details.'
      );
    }

    return quiz as QuizRecord;
  };

  // Save the final quiz score against the signed-in learner.
  const saveQuizProgress = useCallback(async () => {
    if (savingRef.current || savedRef.current) return;

    savingRef.current = true;
    setSaveStatus('saving');
    setSaveError('');

    try {
      const quiz = await findQuiz();

      await completeQuiz({
        quizId: quiz._id,
        title: quiz.title,
        score,
      });

      savedRef.current = true;

      if (mountedRef.current) {
        setSaveStatus('saved');
      }
    } catch (error) {
      console.error('Spanish Shapes Quiz progress error:', error);

      if (mountedRef.current) {
        setSaveStatus('error');

        setSaveError(
          error instanceof Error
            ? error.message
            : 'Your quiz progress could not be saved. Please try again.'
        );
      }
    } finally {
      savingRef.current = false;
    }
  }, [score]);

  // Automatically save when all fifteen questions are completed.
  useEffect(() => {
    if (finished) {
      void saveQuizProgress();
    }
  }, [finished, saveQuizProgress]);

  const nextQuestion = () => {
    if (index === QUESTIONS.length - 1) {
      setFinished(true);
    } else {
      setIndex(i => i + 1);
    }

    setSelected(null);
  };

  const choose = (answer: string) => {
    if (selected !== null || finished) return;

    setSelected(answer);

    const correct = answer === question.correct;

    if (correct) setScore(s => s + 1);

    speak(
      correct
        ? '¡Muy bien! ¡Respuesta correcta!'
        : 'Buen intento. Sigue practicando.',
      nextQuestion
    );
  };

  const goBack = () => {
    clearNarration();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: { language: 'spanish', activity: 'quizzes' },
      });
    }
  };

  const startAgain = () => {
    if (savingRef.current) return;

    clearNarration();

    savedRef.current = false;

    setSaveStatus('idle');
    setSaveError('');
    setScore(0);
    setIndex(0);
    setSelected(null);
    setFinished(false);
  };

  const retrySaving = () => {
    if (savingRef.current || savedRef.current) return;

    void saveQuizProgress();
  };

  const toggleSound = () => {
    clearNarration();
    setSoundOn(v => !v);
  };

  const level = Math.floor(index / 5) + 1;
  const correctShapeSymbol = getCorrectShapeSymbol(question.correct);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={goBack}
            style={styles.smallButton}
            accessibilityRole="button"
          >
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleSound}
            style={styles.smallButton}
            accessibilityRole="button"
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>ESPAÑOL • SPANISH</Text>

        <Text style={styles.heading}>Formas Test 🇪🇸</Text>

        <Text style={styles.subtitle}>
          Listen carefully and choose the right shape!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.emoji}>🏆🎉🌟</Text>

            <Text style={styles.questionTitle}>¡Excelente!</Text>

            <Text style={styles.result}>
              {score} / {QUESTIONS.length}
            </Text>

            <Text style={styles.helper}>
              You finished all three levels!
            </Text>

            <View style={styles.statusCard}>
              {saveStatus === 'saving' && (
                <>
                  <Text style={styles.statusEmoji}>⏳</Text>

                  <Text style={styles.statusTitle}>
                    Saving your progress...
                  </Text>

                  <Text style={styles.statusText}>
                    Please wait a moment!
                  </Text>
                </>
              )}

              {saveStatus === 'saved' && (
                <>
                  <Text style={styles.statusEmoji}>✅</Text>

                  <Text style={styles.successTitle}>
                    Progress saved successfully!
                  </Text>
                </>
              )}

              {saveStatus === 'error' && (
                <>
                  <Text style={styles.statusEmoji}>⚠️</Text>

                  <Text style={styles.errorTitle}>
                    Progress could not be saved.
                  </Text>

                  <Text style={styles.statusText}>
                    {saveError}
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={retrySaving}
                    accessibilityRole="button"
                  >
                    <Text style={styles.retryText}>🔄 Try Again</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={startAgain}
              disabled={saveStatus === 'saving'}
              accessibilityRole="button"
            >
              <Text style={styles.primaryText}>🔁 Play Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={goBack}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryText}>
                Back to Categories
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                Question {index + 1} of {QUESTIONS.length}
              </Text>

              <Text style={styles.progressText}>
                ⭐ {score} points
              </Text>
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${((index + 1) / QUESTIONS.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.level}>
              LEVEL {level} · {LEVEL_NAMES[level - 1]}
            </Text>

            <View style={styles.card}>
              <Text style={styles.quizEmoji}>🧩</Text>

              <Text style={styles.questionTitle}>
                {question.prompt}
              </Text>

              <TouchableOpacity
                onPress={() => speak(question.spokenPrompt)}
                disabled={selected !== null}
                style={styles.listenButton}
                accessibilityRole="button"
              >
                <Text style={styles.listenText}>🔊 Hear Spanish</Text>
              </TouchableOpacity>

              <View style={styles.answers}>
                {question.choices.map((answer) => {
                  const answered = selected !== null;
                  const isCorrect = answer === question.correct;
                  const chosen = selected === answer;

                  const background =
                    answered && isCorrect
                      ? '#DDF5E4'
                      : answered && chosen
                        ? '#FFE3E3'
                        : '#F0E9FF';

                  return (
                    <TouchableOpacity
                      key={answer}
                      onPress={() => choose(answer)}
                      disabled={answered}
                      style={[
                        styles.answer,
                        { backgroundColor: background },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Answer ${answer}`}
                    >
                      <Text style={styles.answerText}>{answer}</Text>

                      {answered && isCorrect && (
                        <Text style={styles.tick}>✓</Text>
                      )}

                      {answered && chosen && !isCorrect && (
                        <Text style={styles.tick}>✕</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selected !== null && (
                <View style={styles.feedbackArea}>
                  <Text style={styles.correctShapeSymbol}>
                    {correctShapeSymbol}
                  </Text>

                  <Text style={styles.feedback}>
                    {selected === question.correct
                      ? '🌟 ¡Muy bien!'
                      : `💗 Good try! The answer is ${question.correct}.`}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 40,
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  smallButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },

  smallButtonText: {
    color: PURPLE,
    fontSize: 14,
    fontWeight: '700',
  },

  eyebrow: {
    color: PURPLE,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
    fontSize: 12,
  },

  heading: {
    color: DARK,
    fontWeight: '900',
    textAlign: 'center',
    fontSize: 29,
    marginTop: 8,
  },

  subtitle: {
    color: '#766E8D',
    textAlign: 'center',
    fontSize: 15,
    marginTop: 8,
    marginBottom: 24,
  },

  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  progressText: {
    color: '#6C6282',
    fontWeight: '700',
  },

  track: {
    backgroundColor: '#E1D8F7',
    height: 11,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 18,
  },

  fill: {
    backgroundColor: '#8C71D9',
    height: '100%',
    borderRadius: 12,
  },

  level: {
    color: PURPLE,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: 'center',
    shadowColor: '#9276CA',
    shadowOpacity: 0.11,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },

  quizEmoji: {
    fontSize: 66,
    marginBottom: 10,
  },

  emoji: {
    fontSize: 60,
    marginVertical: 20,
  },

  questionTitle: {
    fontSize: 23,
    color: DARK,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 32,
  },

  listenButton: {
    backgroundColor: '#E8F4FF',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 20,
    marginVertical: 20,
  },

  listenText: {
    color: '#3064B0',
    fontWeight: '800',
    fontSize: 16,
  },

  answers: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },

  answer: {
    width: '47%',
    minHeight: 95,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },

  answerText: {
    fontSize: 23,
    fontWeight: '900',
    color: PURPLE,
  },

  tick: {
    fontSize: 21,
    fontWeight: '900',
    color: '#338957',
  },

  feedbackArea: {
    alignItems: 'center',
    marginTop: 16,
  },

  correctShapeSymbol: {
    fontSize: 56,
  },

  feedback: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    color: PURPLE,
  },

  result: {
    fontSize: 48,
    fontWeight: '900',
    color: PURPLE,
    marginTop: 16,
  },

  helper: {
    color: '#766E8D',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 16,
  },

  primaryButton: {
    backgroundColor: PURPLE,
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
    minWidth: 190,
  },

  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },

  secondaryButton: {
    backgroundColor: '#E9DFFB',
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
    minWidth: 190,
  },

  secondaryText: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 16,
  },

  statusCard: {
    width: '100%',
    backgroundColor: '#F4F0FF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginTop: 12,
  },

  statusEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },

  statusTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },

  successTitle: {
    color: '#21834A',
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
  },

  errorTitle: {
    color: '#C34242',
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
  },

  statusText: {
    color: '#756989',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  retryButton: {
    backgroundColor: '#FCE5E5',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 16,
    marginTop: 16,
  },

  retryText: {
    color: '#B53B3B',
    fontWeight: '800',
    fontSize: 15,
  },
});

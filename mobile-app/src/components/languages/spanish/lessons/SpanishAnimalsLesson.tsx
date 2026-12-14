
import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';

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
import { completeLesson } from '@/services/progress';

type Animal = {
  spanish: string;
  english: string;
  emoji: string;
  sentence: string;
  translation: string;
};

const ANIMALS: Animal[] = [
  { spanish: 'Gato', english: 'Cat', emoji: '🐱', sentence: 'Este es un gato.', translation: 'This is a cat.' },
  { spanish: 'Perro', english: 'Dog', emoji: '🐶', sentence: 'Este es un perro.', translation: 'This is a dog.' },
  { spanish: 'Vaca', english: 'Cow', emoji: '🐮', sentence: 'Esta es una vaca.', translation: 'This is a cow.' },
  { spanish: 'Caballo', english: 'Horse', emoji: '🐴', sentence: 'Este es un caballo.', translation: 'This is a horse.' },
  { spanish: 'Pájaro', english: 'Bird', emoji: '🐦', sentence: 'Este es un pájaro.', translation: 'This is a bird.' },
  { spanish: 'Pez', english: 'Fish', emoji: '🐟', sentence: 'Este es un pez.', translation: 'This is a fish.' },
  { spanish: 'León', english: 'Lion', emoji: '🦁', sentence: 'Este es un león.', translation: 'This is a lion.' },
  { spanish: 'Elefante', english: 'Elephant', emoji: '🐘', sentence: 'Este es un elefante.', translation: 'This is an elephant.' },
  { spanish: 'Conejo', english: 'Rabbit', emoji: '🐰', sentence: 'Este es un conejo.', translation: 'This is a rabbit.' },
  { spanish: 'Pato', english: 'Duck', emoji: '🦆', sentence: 'Este es un pato.', translation: 'This is a duck.' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

const SPANISH_LANGUAGE_ID = '6b183363ca12cb526a8d6a6a';

type LessonRecord = {
  _id: string;
  title: string;
  category: string;
};

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export default function SpanishAnimalsLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState('');

  const animal = ANIMALS[index];

  const narrationId = useRef(0);
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mountedRef = useRef(true);
  const savingRef = useRef(false);
  const savedRef = useRef(false);

  // Cancel callbacks and currently playing speech.
  const stopNarration = () => {
    narrationId.current += 1;

    if (pauseTimer.current !== null) {
      clearTimeout(pauseTimer.current);
      pauseTimer.current = null;
    }

    void Speech.stop();
  };

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      stopNarration();
    };
  }, []);

  // Read the animal name, then pause before reading the sentence.
  const speakAnimal = () => {
    stopNarration();

    if (!soundOn || finished) return;

    const id = narrationId.current;

    Speech.speak(animal.spanish, {
      language: 'es-ES',
      rate: 0.74,
      pitch: 1,
      onDone: () => {
        if (id !== narrationId.current) return;

        pauseTimer.current = setTimeout(() => {
          pauseTimer.current = null;

          if (id !== narrationId.current) return;

          Speech.speak(animal.sentence, {
            language: 'es-ES',
            rate: 0.76,
            pitch: 1,
          });
        }, 850);
      },
    });
  };

  // Automatically narrate each animal.
  useEffect(() => {
    if (finished || !soundOn) {
      stopNarration();
      return;
    }

    const timer = setTimeout(() => speakAnimal(), 350);

    return () => {
      clearTimeout(timer);
      stopNarration();
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, soundOn, finished]);

  // Retrieve the Spanish Animals lesson from MongoDB.
  const findLesson = async (): Promise<LessonRecord> => {
    const response = await apiRequest<unknown>(
      `/lessons/language/${SPANISH_LANGUAGE_ID}`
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
        item.category.toLowerCase() === 'animals'
    );

    if (matches.length !== 1) {
      throw new Error(
        'Spanish Animals lesson could not be uniquely identified in the backend.'
      );
    }

    const lesson = matches[0];

    if (
      typeof lesson._id !== 'string' ||
      typeof lesson.title !== 'string' ||
      !lesson.title.trim()
    ) {
      throw new Error(
        'Spanish Animals lesson has incomplete backend details.'
      );
    }

    return lesson as LessonRecord;
  };

  // Save completion against the signed-in learner.
  const saveLessonProgress = useCallback(async () => {
    if (savingRef.current || savedRef.current) return;

    savingRef.current = true;
    setSaveStatus('saving');
    setSaveError('');

    try {
      const lesson = await findLesson();

      await completeLesson(lesson._id, lesson.title);

      savedRef.current = true;

      if (mountedRef.current) {
        setSaveStatus('saved');
      }
    } catch (error) {
      console.error('Spanish Animals Lesson progress error:', error);

      if (mountedRef.current) {
        setSaveStatus('error');

        setSaveError(
          error instanceof Error
            ? error.message
            : 'Your lesson progress could not be saved. Please try again.'
        );
      }
    } finally {
      savingRef.current = false;
    }
  }, []);

  // Automatically save when all ten animals have been completed.
  useEffect(() => {
    if (finished) {
      void saveLessonProgress();
    }
  }, [finished, saveLessonProgress]);

  // Announce lesson completion.
  useEffect(() => {
    if (!finished || !soundOn) return;

    const timer = setTimeout(() => {
      void Speech.stop().then(() => {
        Speech.speak(
          '¡Muy bien! ¡Has aprendido los animales en español!',
          {
            language: 'es-ES',
            rate: 0.8,
          }
        );
      });
    }, 450);

    return () => {
      clearTimeout(timer);
      void Speech.stop();
    };
  }, [finished, soundOn]);

  const goBack = () => {
    stopNarration();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: { language: 'spanish', activity: 'lessons' },
      });
    }
  };

  const next = () => {
    stopNarration();

    if (index === ANIMALS.length - 1) {
      setFinished(true);
    } else {
      setIndex((current) => current + 1);
    }
  };

  const previous = () => {
    if (index === 0) return;

    stopNarration();
    setIndex((current) => Math.max(0, current - 1));
  };

  const replay = () => {
    stopNarration();

    savingRef.current = false;
    savedRef.current = false;

    setSaveStatus('idle');
    setSaveError('');
    setIndex(0);
    setFinished(false);
  };

  const retrySaving = () => {
    if (savingRef.current || savedRef.current) return;

    void saveLessonProgress();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={goBack}
            style={styles.smallButton}
          >
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              stopNarration();
              setSoundOn((current) => !current);
            }}
            style={styles.smallButton}
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>ESPAÑOL • SPANISH</Text>

        <Text style={styles.heading}>Animales 🐾</Text>

        <Text style={styles.subtitle}>
          Learn animal names in Spanish!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🐾</Text>

            <Text style={styles.word}>¡Muy bien!</Text>

            <Text style={styles.english}>
              Amazing! You learned {ANIMALS.length} animals in Spanish.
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
                    accessibilityRole="button"
                    style={styles.retryButton}
                    onPress={retrySaving}
                  >
                    <Text style={styles.retryText}>
                      🔄 Try Again
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.primaryButton}
              onPress={replay}
            >
              <Text style={styles.primaryText}>
                🔁 Learn Again
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondaryButton}
              onPress={goBack}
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
                Animal {index + 1} of {ANIMALS.length}
              </Text>

              <Text style={styles.progressText}>
                {Math.round(((index + 1) / ANIMALS.length) * 100)}%
              </Text>
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${((index + 1) / ANIMALS.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.card}>
              <View style={styles.animalCircle}>
                <Text style={styles.emoji}>{animal.emoji}</Text>
              </View>

              <Text style={styles.word}>{animal.spanish}</Text>

              <Text style={styles.english}>{animal.english}</Text>

              <View style={styles.sentenceBox}>
                <Text style={styles.sentence}>
                  {animal.sentence}
                </Text>

                <Text style={styles.translation}>
                  {animal.translation}
                </Text>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={!soundOn}
                onPress={speakAnimal}
                style={[
                  styles.listenButton,
                  !soundOn && styles.disabled,
                ]}
              >
                <Text style={styles.listenText}>
                  🔊 Hear Spanish
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.navigation}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={index === 0}
                style={[
                  styles.secondaryButton,
                  styles.navButton,
                  index === 0 && styles.disabled,
                ]}
                onPress={previous}
              >
                <Text style={styles.secondaryText}>
                  ← Previous
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.primaryButton,
                  styles.navButton,
                ]}
                onPress={next}
              >
                <Text style={styles.primaryText}>
                  {index === ANIMALS.length - 1
                    ? 'Finish 🎉'
                    : 'Next →'}
                </Text>
              </TouchableOpacity>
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
    marginBottom: 26,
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
    marginBottom: 22,
  },

  fill: {
    backgroundColor: '#8C71D9',
    height: '100%',
    borderRadius: 12,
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

  animalCircle: {
    height: 170,
    width: 170,
    borderRadius: 85,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9DDFF',
    marginBottom: 20,
  },

  emoji: {
    fontSize: 94,
  },

  celebration: {
    fontSize: 64,
    marginVertical: 30,
  },

  word: {
    fontSize: 34,
    color: DARK,
    fontWeight: '900',
    textAlign: 'center',
  },

  english: {
    fontSize: 18,
    color: '#7C728E',
    textAlign: 'center',
    marginTop: 6,
  },

  sentenceBox: {
    marginTop: 22,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: '#F6F1FF',
    width: '100%',
    alignItems: 'center',
  },

  sentence: {
    fontSize: 20,
    color: PURPLE,
    fontWeight: '800',
    textAlign: 'center',
  },

  translation: {
    fontSize: 15,
    color: '#766E8D',
    textAlign: 'center',
    marginTop: 6,
  },

  listenButton: {
    backgroundColor: '#E8F4FF',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 20,
    marginTop: 24,
  },

  listenText: {
    color: '#3064B0',
    fontWeight: '800',
    fontSize: 17,
  },

  navigation: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },

  navButton: {
    flex: 1,
  },

  primaryButton: {
    backgroundColor: PURPLE,
    paddingVertical: 17,
    paddingHorizontal: 20,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
  },

  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  secondaryButton: {
    backgroundColor: '#E9DFFB',
    paddingVertical: 17,
    paddingHorizontal: 20,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
  },

  secondaryText: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 16,
  },

  disabled: {
    opacity: 0.4,
  },

  statusCard: {
    width: '100%',
    backgroundColor: '#F4F0FF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginTop: 22,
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

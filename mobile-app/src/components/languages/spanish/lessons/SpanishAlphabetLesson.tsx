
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

// The modern Spanish alphabet contains 27 letters, including Ñ.
// CH and LL are combinations of letters, not separate alphabet letters.
const LETTERS = [
  { letter: 'A', name: 'a', word: 'Árbol', english: 'Tree', emoji: '🌳' },
  { letter: 'B', name: 'be', word: 'Barco', english: 'Boat', emoji: '⛵' },
  { letter: 'C', name: 'ce', word: 'Casa', english: 'House', emoji: '🏠' },
  { letter: 'D', name: 'de', word: 'Delfín', english: 'Dolphin', emoji: '🐬' },
  { letter: 'E', name: 'e', word: 'Elefante', english: 'Elephant', emoji: '🐘' },
  { letter: 'F', name: 'efe', word: 'Flor', english: 'Flower', emoji: '🌸' },
  { letter: 'G', name: 'ge', word: 'Gato', english: 'Cat', emoji: '🐱' },
  { letter: 'H', name: 'hache', word: 'Helado', english: 'Ice cream', emoji: '🍦' },
  { letter: 'I', name: 'i', word: 'Isla', english: 'Island', emoji: '🏝️' },
  { letter: 'J', name: 'jota', word: 'Jirafa', english: 'Giraffe', emoji: '🦒' },
  { letter: 'K', name: 'ka', word: 'Koala', english: 'Koala', emoji: '🐨' },
  { letter: 'L', name: 'ele', word: 'Luna', english: 'Moon', emoji: '🌙' },
  { letter: 'M', name: 'eme', word: 'Manzana', english: 'Apple', emoji: '🍎' },
  { letter: 'N', name: 'ene', word: 'Nube', english: 'Cloud', emoji: '☁️' },
  { letter: 'Ñ', name: 'eñe', word: 'Ñandú', english: 'Rhea (bird)', emoji: '🐦' },
  { letter: 'O', name: 'o', word: 'Oso', english: 'Bear', emoji: '🐻' },
  { letter: 'P', name: 'pe', word: 'Pato', english: 'Duck', emoji: '🦆' },
  { letter: 'Q', name: 'cu', word: 'Queso', english: 'Cheese', emoji: '🧀' },
  { letter: 'R', name: 'erre', word: 'Ratón', english: 'Mouse', emoji: '🐭' },
  { letter: 'S', name: 'ese', word: 'Sol', english: 'Sun', emoji: '☀️' },
  { letter: 'T', name: 'te', word: 'Tortuga', english: 'Turtle', emoji: '🐢' },
  { letter: 'U', name: 'u', word: 'Uvas', english: 'Grapes', emoji: '🍇' },
  { letter: 'V', name: 'uve', word: 'Vaca', english: 'Cow', emoji: '🐄' },
  { letter: 'W', name: 'uve doble', word: 'Wifi', english: 'Wi-Fi', emoji: '📶' },
  { letter: 'X', name: 'equis', word: 'Xilófono', english: 'Xylophone', emoji: '🎶' },
  { letter: 'Y', name: 'ye', word: 'Yogur', english: 'Yogurt', emoji: '🥣' },
  { letter: 'Z', name: 'zeta', word: 'Zapato', english: 'Shoe', emoji: '👟' },
] as const;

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

export default function SpanishAlphabetLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState('');

  const current = LETTERS[index];

  // Track narration so old callbacks cannot speak after navigation.
  const narrationId = useRef(0);
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mountedRef = useRef(true);
  const savingRef = useRef(false);
  const savedRef = useRef(false);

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

  // Speak the Spanish letter name first, followed by its example word.
  const speakLetterAndWord = () => {
    stopNarration();

    if (!soundOn || finished) return;

    const id = narrationId.current;

    Speech.speak(current.name, {
      language: 'es-ES',
      rate: 0.72,
      pitch: 1,
      onDone: () => {
        if (id !== narrationId.current) return;

        pauseTimer.current = setTimeout(() => {
          pauseTimer.current = null;

          if (id !== narrationId.current) return;

          Speech.speak(current.word, {
            language: 'es-ES',
            rate: 0.76,
            pitch: 1,
          });
        }, 850);
      },
    });
  };

  useEffect(() => {
    if (finished || !soundOn) {
      stopNarration();
      return;
    }

    const timer = setTimeout(() => speakLetterAndWord(), 350);

    return () => {
      clearTimeout(timer);
      stopNarration();
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, soundOn, finished]);

  const speakCurrent = () => speakLetterAndWord();

  // Retrieve the actual Spanish Alphabet lesson from MongoDB.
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
        item.category.toLowerCase() === 'alphabet'
    );

    if (matches.length !== 1) {
      throw new Error(
        'Spanish Alphabet lesson could not be uniquely identified in the backend.'
      );
    }

    const lesson = matches[0];

    if (
      typeof lesson._id !== 'string' ||
      typeof lesson.title !== 'string' ||
      !lesson.title.trim()
    ) {
      throw new Error(
        'Spanish Alphabet lesson has incomplete backend details.'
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
      console.error('Spanish Alphabet Lesson progress error:', error);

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

  // Automatically save when the child finishes all 27 letters.
  useEffect(() => {
    if (finished) {
      void saveLessonProgress();
    }
  }, [finished, saveLessonProgress]);

  // Announce lesson completion.
  useEffect(() => {
    if (!finished || !soundOn) return;

    const timer = setTimeout(() => {
      Speech.speak(
        '¡Muy bien! ¡Has aprendido las veintisiete letras del alfabeto español!',
        {
          language: 'es-ES',
          rate: 0.8,
        }
      );
    }, 400);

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

    if (index === LETTERS.length - 1) {
      setFinished(true);
    } else {
      setIndex((prev) => prev + 1);
    }
  };

  const previous = () => {
    stopNarration();
    setIndex((prev) => Math.max(0, prev - 1));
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
              setSoundOn((value) => !value);
            }}
            style={styles.smallButton}
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>ESPAÑOL • SPANISH</Text>

        <Text style={styles.heading}>Alfabeto Español 🇪🇸</Text>

        <Text style={styles.subtitle}>
          Learn the 27 letters of the Spanish alphabet!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🌟</Text>

            <Text style={styles.word}>¡Muy bien!</Text>

            <Text style={styles.english}>
              Amazing! You learned all 27 Spanish letters.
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
              <Text style={styles.primaryText}>🔁 Learn Again</Text>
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
                Letter {index + 1} of {LETTERS.length}
              </Text>

              <Text style={styles.progressText}>
                {Math.round(((index + 1) / LETTERS.length) * 100)}%
              </Text>
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${((index + 1) / LETTERS.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.card}>
              <View style={styles.letterCircle}>
                <Text style={styles.bigLetter}>
                  {current.letter}
                </Text>
              </View>

              <Text style={styles.emoji}>{current.emoji}</Text>

              <Text style={styles.word}>{current.word}</Text>

              <Text style={styles.english}>{current.english}</Text>

              {current.letter === 'Ñ' && (
                <Text style={styles.note}>
                  Ñ is called “eñe” and is a separate letter in Spanish.
                </Text>
              )}

              {current.letter === 'H' && (
                <Text style={styles.note}>
                  H is normally silent at the beginning of Spanish words like “helado.”
                </Text>
              )}

              <TouchableOpacity
                accessibilityRole="button"
                onPress={speakCurrent}
                style={styles.listenButton}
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
                  {index === LETTERS.length - 1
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

  letterCircle: {
    height: 126,
    width: 126,
    borderRadius: 63,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9DDFF',
  },

  bigLetter: {
    fontSize: 82,
    fontWeight: '900',
    color: PURPLE,
    lineHeight: 106,
  },

  emoji: {
    fontSize: 74,
    marginTop: 18,
    marginBottom: 4,
  },

  celebration: {
    fontSize: 65,
    marginVertical: 30,
  },

  word: {
    fontSize: 32,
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

  note: {
    textAlign: 'center',
    color: '#655B76',
    fontSize: 14,
    marginTop: 12,
    lineHeight: 21,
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

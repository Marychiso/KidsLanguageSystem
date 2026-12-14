
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Speech from 'expo-speech';
import { LearningColors as C } from '@/constants/learning-theme';
import { completeQuiz } from '@/services/progress';

type Props = { onExit: () => void };
type Stage = 'easy' | 'medium' | 'complete';

// Russian Cyrillic alphabet
const EASY_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
const MEDIUM_LETTERS = ['Ж', 'З', 'И', 'К', 'Л', 'М', 'Н', 'О', 'Р', 'С'];

const MEDIUM_TARGET = 5;
const OPENING_DELAY = 1600;
const SUCCESS_DELAY = 1500;

// Russian Alphabet Quiz registered in the backend.
const RUSSIAN_ALPHABET_QUIZ_ID = '6b1c031da74a5e248537dfb0';
const QUIZ_TITLE = 'Alphabet Quiz';
// Six easy-level letters plus five medium-level correct answers.
const TOTAL_QUIZ_SCORE = EASY_LETTERS.length + MEDIUM_TARGET;

function shuffle(values: string[]) {
  const copy = [...values];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function chooseTarget(values: string[], previous?: string) {
  const candidates = values.filter((letter) => letter !== previous);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function RussianAlphabetQuiz({ onExit }: Props) {
  const [stage, setStage] = useState<Stage>('easy');
  const [easyIndex, setEasyIndex] = useState(0);
  const [easyComplete, setEasyComplete] = useState(false);

  const [mediumCorrect, setMediumCorrect] = useState(0);

  const [mediumTarget, setMediumTarget] = useState(
    () => chooseTarget(MEDIUM_LETTERS)
  );

  const [mediumChoices, setMediumChoices] = useState(
    () => shuffle(MEDIUM_LETTERS)
  );

  const [questionReady, setQuestionReady] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progressSaved, setProgressSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const saveInFlight = useRef(false);
  const progressSavedRef = useRef(false);
  const soundOnRef = useRef(true);
  const voiceRef = useRef<string | undefined>(undefined);
  const generation = useRef(0);

  const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopSpeech = useCallback(() => {
    generation.current += 1;
    void Speech.stop().catch(() => {});
  }, []);

  const clearAnswerTimer = useCallback(() => {
    if (answerTimer.current) {
      clearTimeout(answerTimer.current);
      answerTimer.current = null;
    }
  }, []);

  // Russian narration
  const say = useCallback(async (words: string) => {
    if (!soundOnRef.current) return;

    const currentGeneration = ++generation.current;

    try {
      await Speech.stop();

      if (
        currentGeneration !== generation.current ||
        !soundOnRef.current
      ) {
        return;
      }

      Speech.speak(words, {
        language: 'ru-RU',
        voice: voiceRef.current,
        rate: 0.82,
        pitch: 1,
        volume: 1,
      });
    } catch (error) {
      console.warn('Russian Alphabet Quiz audio:', error);
    }
  }, []);

  // Find an available Russian voice
  useEffect(() => {
    let alive = true;

    async function loadVoice() {
      try {
        const voices = await Speech.getAvailableVoicesAsync();

        const russian = voices.filter((voice) =>
          voice.language.toLowerCase().startsWith('ru-ru')
        );

        const otherRussian = voices.filter((voice) =>
          voice.language.toLowerCase().startsWith('ru')
        );

        const chosen =
          russian.find(
            (voice) => voice.quality === Speech.VoiceQuality.Enhanced
          ) ??
          russian[0] ??
          otherRussian.find(
            (voice) => voice.quality === Speech.VoiceQuality.Enhanced
          ) ??
          otherRussian[0];

        if (alive) {
          voiceRef.current = chosen?.identifier;

          if (!chosen) {
            console.warn('No Russian voice found on this device.');
          }
        }
      } catch (error) {
        console.warn('Russian voice selection:', error);
      }
    }

    void loadVoice();

    return () => {
      alive = false;
    };
  }, []);

  const target =
    stage === 'easy'
      ? EASY_LETTERS[easyIndex]
      : mediumTarget;

  const prompt =
    stage === 'easy'
      ? `Найди букву ${target}.`
      : `Где буква ${target}?`;

  // Prepare each question
  useEffect(() => {
    if (stage === 'complete' || (easyComplete && stage === 'easy')) {
      setQuestionReady(false);
      return;
    }

    setQuestionReady(false);
    setFeedback('');
    setSelected(null);
    setLocked(false);

    stopSpeech();

    const timer = setTimeout(() => {
      setQuestionReady(true);
      void say(prompt);
    }, OPENING_DELAY);

    return () => {
      clearTimeout(timer);
      stopSpeech();
    };
  }, [
    stage,
    easyIndex,
    easyComplete,
    mediumTarget,
    prompt,
    say,
    stopSpeech,
  ]);

  // Cleanup
  useEffect(() => {
    return () => {
      clearAnswerTimer();
      stopSpeech();
    };
  }, [clearAnswerTimer, stopSpeech]);

  function toggleSound() {
    const next = !soundOnRef.current;

    soundOnRef.current = next;
    setSoundOn(next);

    if (!next) {
      stopSpeech();
    } else if (stage === 'complete') {
      void say('Молодец! Ты закончил викторину по русскому алфавиту!');
    } else if (easyComplete && stage === 'easy') {
      void say('Молодец! Переходим на средний уровень.');
    } else if (questionReady) {
      void say(prompt);
    }
  }

  async function saveQuizProgress() {
    if (saveInFlight.current || progressSavedRef.current) return;

    saveInFlight.current = true;
    setSaving(true);
    setSaveError('');

    try {
      await completeQuiz({
        quizId: RUSSIAN_ALPHABET_QUIZ_ID,
        title: QUIZ_TITLE,
        score: TOTAL_QUIZ_SCORE,
      });

      progressSavedRef.current = true;
      setProgressSaved(true);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Your quiz result could not be saved. Please try again.'
      );
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  function nextMediumQuestion(previous: string) {
    setMediumTarget(chooseTarget(MEDIUM_LETTERS, previous));
    setMediumChoices(shuffle(MEDIUM_LETTERS));

    setQuestionReady(false);
    setFeedback('');
    setSelected(null);
    setLocked(false);
  }

  function answer(letter: string) {
    if (
      !questionReady ||
      locked ||
      stage === 'complete' ||
      (easyComplete && stage === 'easy')
    ) {
      return;
    }

    setSelected(letter);

    if (letter !== target) {
      setFeedback('❌ Попробуй ещё раз!');
      void say('Попробуй ещё раз!');
      return;
    }

    setLocked(true);
    setFeedback('🌟 Молодец!');
    void say('Молодец!');

    clearAnswerTimer();

    answerTimer.current = setTimeout(() => {
      answerTimer.current = null;

      if (stage === 'easy') {
        if (easyIndex === EASY_LETTERS.length - 1) {
          setEasyComplete(true);
          setQuestionReady(false);
          setFeedback('🎉 Лёгкий уровень завершён!');
          void say('Молодец! Лёгкий уровень завершён!');
        } else {
          setEasyIndex((value) => value + 1);
        }
      } else {
        const next = mediumCorrect + 1;

        setMediumCorrect(next);

        if (next >= MEDIUM_TARGET) {
          setStage('complete');
          void say('Замечательно! Ты закончил викторину!');
          void saveQuizProgress();
        } else {
          nextMediumQuestion(target);
        }
      }
    }, SUCCESS_DELAY);
  }

  function beginMedium() {
    if (!easyComplete) return;

    clearAnswerTimer();
    stopSpeech();

    setMediumCorrect(0);
    nextMediumQuestion(mediumTarget);
    setStage('medium');
  }

  function backToEasy() {
    clearAnswerTimer();
    stopSpeech();

    setEasyComplete(false);
    setEasyIndex(0);
    setFeedback('');
    setSelected(null);
    setLocked(false);
    setStage('easy');
  }

  function replay() {
    clearAnswerTimer();
    stopSpeech();

    progressSavedRef.current = false;
    saveInFlight.current = false;
    setProgressSaved(false);
    setSaveError('');
    setSaving(false);

    setEasyIndex(0);
    setEasyComplete(false);
    setMediumCorrect(0);

    nextMediumQuestion(mediumTarget);
    setStage('easy');
  }

  function exit() {
    clearAnswerTimer();
    stopSpeech();
    onExit();
  }

  const choices =
    stage === 'easy'
      ? EASY_LETTERS
      : mediumChoices;

  const progress =
    stage === 'easy'
      ? easyComplete
        ? EASY_LETTERS.length
        : easyIndex
      : mediumCorrect;

  const total =
    stage === 'easy'
      ? EASY_LETTERS.length
      : MEDIUM_TARGET;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          onPress={stage === 'medium' ? backToEasy : exit}
          style={styles.backButton}
        >
          <Text style={styles.backText}>
            {stage === 'medium' ? '← Лёгкий уровень' : '← Назад'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={toggleSound}
          style={styles.soundButton}
        >
          <Text style={styles.soundText}>
            {soundOn ? '🔊 Звук вкл.' : '🔇 Звук выкл.'}
          </Text>
        </Pressable>
      </View>

      {stage === 'complete' ? (
        <>
          <View style={styles.completeCard}>
            <Text style={styles.bigEmoji}>🏆 🇷🇺 🎉</Text>

            <Text style={styles.title}>
              Звезда русского алфавита!
            </Text>

            <Text style={styles.description}>
              Молодец! You completed both Russian Alphabet Quiz levels!
            </Text>

            <Text style={styles.stars}>⭐ ⭐ ⭐</Text>
            <Text style={styles.scoreText}>
              Score: {TOTAL_QUIZ_SCORE} / {TOTAL_QUIZ_SCORE}
            </Text>

            {saving && (
              <Text style={styles.savingText}>Saving your result...</Text>
            )}

            {progressSaved && (
              <View style={styles.savedBox}>
                <Text style={styles.savedTitle}>✓ Progress saved successfully!</Text>
                <Text style={styles.savedDescription}>
                  Your Russian Alphabet Quiz result has been recorded.
                </Text>
              </View>
            )}

            {!!saveError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorTitle}>Progress not saved.</Text>
                <Text style={styles.errorDescription}>{saveError}</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={saving}
                  onPress={() => void saveQuizProgress()}
                  style={[styles.retryButton, saving && styles.disabled]}
                >
                  <Text style={styles.retryButtonText}>
                    {saving ? 'Saving...' : 'Try Again'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            style={styles.mainButton}
            onPress={replay}
            disabled={saving}
          >
            <Text style={styles.mainButtonText}>
              🔄 Играть снова
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={exit}
            disabled={saving}
          >
            <Text style={styles.secondaryText}>
              Завершить ✓
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.header}>
            <Text style={styles.bigEmoji}>🇷🇺 🔤 ✨</Text>

            <Text style={styles.title}>
              Викторина по алфавиту
            </Text>

            <Text style={styles.description}>
              {stage === 'easy'
                ? 'Лёгкий уровень • Easy Level'
                : 'Средний уровень • Medium Level'}
            </Text>
          </View>

          <View style={styles.progressCard}>
            <Text style={styles.progressText}>
              {stage === 'easy' ? 'Буквы' : 'Правильные ответы'}:
              {' '}{progress} / {total}
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(progress / total) * 100}%` },
                ]}
              />
            </View>
          </View>

          {easyComplete && stage === 'easy' ? (
            <View style={styles.questionCard}>
              <Text style={styles.questionEmoji}>🌟 🎊 🌟</Text>

              <Text style={styles.question}>
                Молодец!
              </Text>

              <Text style={styles.helper}>
                You've finished the easy level. Ready for a challenge?
              </Text>

              <Pressable
                accessibilityRole="button"
                onPress={beginMedium}
                style={styles.listenButton}
              >
                <Text style={styles.listenText}>
                  Средний уровень →
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.questionCard}>
                <Text style={styles.questionEmoji}>
                  {questionReady ? '👂' : '⏳'}
                </Text>

                <Text style={styles.question}>
                  {questionReady ? prompt : 'Приготовься...'}
                </Text>

                <Text style={styles.helper}>
                  {questionReady
                    ? 'Послушай и нажми на правильную букву!'
                    : 'Get ready for your question...'}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={!soundOn || !questionReady}
                  onPress={() => void say(prompt)}
                  style={[
                    styles.listenButton,
                    (!soundOn || !questionReady) && styles.disabled,
                  ]}
                >
                  <Text style={styles.listenText}>
                    🔊 Послушать ещё раз
                  </Text>
                </Pressable>
              </View>

              <View style={styles.letterGrid}>
                {choices.map((letter, index) => {
                  const background = [
                    '#FFE0EB',
                    '#DDEBFF',
                    '#E2F5E5',
                    '#FFF0C7',
                    '#E9E1FF',
                  ][index % 5];

                  return (
                    <Pressable
                      key={letter}
                      accessibilityRole="button"
                      accessibilityLabel={`Russian letter ${letter}`}
                      disabled={!questionReady || locked}
                      onPress={() => answer(letter)}
                      style={({ pressed }) => [
                        styles.letterCard,
                        { backgroundColor: background },
                        selected === letter &&
                          (letter === target
                            ? styles.correctBorder
                            : styles.wrongBorder),
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.letter}>
                        {letter}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {!!feedback && (
            <View style={styles.feedbackCard}>
              <Text style={styles.feedback}>
                {feedback}
              </Text>
            </View>
          )}

          <View style={styles.tipCard}>
            <Text style={styles.tip}>
              🌈 В русском алфавите 33 буквы. Слушай внимательно и учись произносить каждую букву!
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 50,
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20,
  },

  backButton: {
    backgroundColor: C.blue,
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 18,
  },

  backText: {
    color: C.primary,
    fontSize: 14,
    fontWeight: '800',
  },

  soundButton: {
    backgroundColor: '#DDF7E5',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
  },

  soundText: {
    color: C.text,
    fontSize: 13,
    fontWeight: '800',
  },

  header: {
    backgroundColor: '#DDEBFF',
    borderRadius: 27,
    padding: 22,
    alignItems: 'center',
    marginBottom: 20,
  },

  bigEmoji: {
    fontSize: 44,
    textAlign: 'center',
    marginBottom: 12,
  },

  title: {
    color: C.text,
    fontSize: 25,
    textAlign: 'center',
    fontWeight: '800',
  },

  description: {
    color: C.textSecondary,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 23,
    marginTop: 10,
  },

  progressCard: {
    backgroundColor: '#FFF0C7',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },

  progressText: {
    color: C.text,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
  },

  progressTrack: {
    height: 12,
    backgroundColor: C.white,
    borderRadius: 9,
    marginTop: 13,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#43A866',
    borderRadius: 9,
  },

  questionCard: {
    backgroundColor: '#FFE5EF',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },

  questionEmoji: {
    fontSize: 39,
    marginBottom: 10,
  },

  question: {
    color: C.text,
    fontSize: 24,
    textAlign: 'center',
    fontWeight: '800',
    marginBottom: 8,
  },

  helper: {
    color: C.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 21,
  },

  listenButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 23,
    paddingVertical: 14,
    borderRadius: 17,
  },

  listenText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.45,
  },

  letterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  letterCard: {
    width: '30%',
    minHeight: 94,
    borderWidth: 3,
    borderColor: 'transparent',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  letter: {
    fontSize: 43,
    fontWeight: '800',
    color: C.primary,
  },

  correctBorder: {
    borderColor: '#2FA85A',
  },

  wrongBorder: {
    borderColor: '#EA6676',
  },

  pressed: {
    opacity: 0.8,
  },

  feedbackCard: {
    backgroundColor: '#FFF0C7',
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
  },

  feedback: {
    fontSize: 20,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  tipCard: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#E9E1FF',
  },

  tip: {
    color: C.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },

  completeCard: {
    backgroundColor: '#FFF0C7',
    padding: 30,
    borderRadius: 28,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 20,
  },

  stars: {
    fontSize: 35,
    marginTop: 23,
  },

  mainButton: {
    backgroundColor: C.primary,
    padding: 17,
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 15,
  },

  mainButtonText: {
    color: C.white,
    fontWeight: '800',
    fontSize: 16,
  },

  secondaryButton: {
    backgroundColor: C.blue,
    padding: 17,
    borderRadius: 18,
    alignItems: 'center',
  },

  secondaryText: {
    color: C.primary,
    fontWeight: '800',
    fontSize: 16,
  },

  scoreText: {
    color: C.text,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 14,
  },

  savingText: {
    color: C.primary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 18,
  },

  savedBox: {
    width: '100%',
    backgroundColor: '#E5F7EA',
    borderRadius: 18,
    padding: 15,
    marginTop: 18,
    alignItems: 'center',
  },

  savedTitle: {
    color: '#20743B',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  savedDescription: {
    color: '#39784B',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },

  errorBox: {
    width: '100%',
    backgroundColor: '#FFF0F0',
    borderRadius: 18,
    padding: 15,
    marginTop: 18,
    alignItems: 'center',
  },

  errorTitle: {
    color: '#B42318',
    fontSize: 16,
    fontWeight: '900',
  },

  errorDescription: {
    color: '#8F2929',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 19,
  },

  retryButton: {
    backgroundColor: C.primary,
    borderRadius: 15,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 14,
  },

  retryButtonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
  },
});

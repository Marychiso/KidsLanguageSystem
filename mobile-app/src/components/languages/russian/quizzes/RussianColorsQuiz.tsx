
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { LearningColors as C } from '@/constants/learning-theme';
import { completeQuiz } from '@/services/progress';

type Props = { onExit: () => void };
type Stage = 'detective' | 'objects' | 'sorting' | 'complete';
type ColorId = 'red' | 'blue' | 'yellow' | 'green' | 'orange' | 'purple' | 'pink' | 'black' | 'white' | 'brown';

type ColorInfo = {
  russian: string;
  english: string;
  hex: string;
  emoji: string;
  example: string;
};

type Question = {
  prompt: string;
  answer: ColorId;
  choices: ColorId[];
  emoji?: string;
};

const COLORS: Record<ColorId, ColorInfo> = {
  red: { russian: 'Красный', english: 'Red', hex: '#EF5350', emoji: '🍎', example: 'Яблоко' },
  blue: { russian: 'Синий', english: 'Blue', hex: '#4285F4', emoji: '🌌', example: 'Небо' },
  yellow: { russian: 'Жёлтый', english: 'Yellow', hex: '#F6D54A', emoji: '🍌', example: 'Банан' },
  green: { russian: 'Зелёный', english: 'Green', hex: '#43B96C', emoji: '🌿', example: 'Трава' },
  orange: { russian: 'Оранжевый', english: 'Orange', hex: '#F59639', emoji: '🍊', example: 'Апельсин' },
  purple: { russian: 'Фиолетовый', english: 'Purple', hex: '#965ACF', emoji: '🌷', example: 'Цветок' },
  pink: { russian: 'Розовый', english: 'Pink', hex: '#F29BC5', emoji: '🌹', example: 'Роза' },
  black: { russian: 'Чёрный', english: 'Black', hex: '#292B33', emoji: '🐈‍⬛', example: 'Кот' },
  white: { russian: 'Белый', english: 'White', hex: '#FFFFFF', emoji: '❄️', example: 'Снег' },
  brown: { russian: 'Коричневый', english: 'Brown', hex: '#94623E', emoji: '🐻', example: 'Медведь' },
};

const DETECTIVE: Question[] = [
  { prompt: 'Найди красный цвет!', answer: 'red', choices: ['blue', 'yellow', 'red', 'green'] },
  { prompt: 'Найди синий цвет!', answer: 'blue', choices: ['pink', 'blue', 'orange', 'purple'] },
  { prompt: 'Найди жёлтый цвет!', answer: 'yellow', choices: ['green', 'yellow', 'brown', 'red'] },
  { prompt: 'Найди зелёный цвет!', answer: 'green', choices: ['green', 'orange', 'pink', 'blue'] },
  { prompt: 'Найди фиолетовый цвет!', answer: 'purple', choices: ['yellow', 'brown', 'purple', 'pink'] },
];

const OBJECTS: Question[] = [
  { prompt: 'Какой предмет красный?', answer: 'red', choices: ['yellow', 'green', 'red', 'orange'] },
  { prompt: 'Какой предмет жёлтый?', answer: 'yellow', choices: ['blue', 'yellow', 'pink', 'brown'] },
  { prompt: 'Какой предмет зелёный?', answer: 'green', choices: ['red', 'orange', 'green', 'purple'] },
  { prompt: 'Какой предмет оранжевый?', answer: 'orange', choices: ['orange', 'pink', 'blue', 'white'] },
  { prompt: 'Какой предмет коричневый?', answer: 'brown', choices: ['yellow', 'brown', 'green', 'red'] },
];

const SORTING: Question[] = [
  { prompt: 'В какую корзину положить яблоко?', answer: 'red', choices: ['red', 'green', 'blue', 'yellow'], emoji: '🍎' },
  { prompt: 'В какую корзину положить банан?', answer: 'yellow', choices: ['orange', 'yellow', 'pink', 'purple'], emoji: '🍌' },
  { prompt: 'В какую корзину положить траву?', answer: 'green', choices: ['blue', 'red', 'green', 'brown'], emoji: '🌿' },
  { prompt: 'В какую корзину положить апельсин?', answer: 'orange', choices: ['yellow', 'green', 'orange', 'pink'], emoji: '🍊' },
  { prompt: 'В какую корзину положить розу?', answer: 'pink', choices: ['brown', 'pink', 'blue', 'red'], emoji: '🌹' },
];

// Russian Colors Quiz ID from the confirmed backend catalogue.
const RUSSIAN_COLORS_QUIZ_ID = '6b1c031da74a5e248537dfb4';
const QUIZ_TITLE = 'Colors Quiz';
const TOTAL_QUESTIONS = DETECTIVE.length + OBJECTS.length + SORTING.length;

const TITLES: Record<Exclude<Stage, 'complete'>, string> = {
  detective: 'Детектив цветов',
  objects: 'Найди предмет',
  sorting: 'Сортировка цветов',
};

export default function RussianColorsQuiz({ onExit }: Props) {
  const [stage, setStage] = useState<Stage>('detective');
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [selected, setSelected] = useState<ColorId | null>(null);
  const [feedback, setFeedback] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progressSaved, setProgressSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const saveInFlight = useRef(false);
  const progressSavedRef = useRef(false);
  const soundRef = useRef(true);
 const voiceRef = useRef<string | undefined>(undefined);
  const speechGeneration = useRef(0);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopSpeech = useCallback(() => {
    speechGeneration.current++;
    void Speech.stop().catch(() => {});
  }, []);

  const clearAdvance = useCallback(() => {
    if (advanceRef.current !== null) {
      clearTimeout(advanceRef.current);
      advanceRef.current = null;
    }
  }, []);

  // Narration is optional and must never block answering or quiz progress.
  const speak = useCallback((words: string, onDone?: () => void) => {
    if (!soundRef.current) return;

    const generation = ++speechGeneration.current;

    void Speech.stop().catch(error => {
      console.warn('Could not stop previous Russian colors narration:', error);
    });

    if (generation !== speechGeneration.current || !soundRef.current) return;

    try {
      Speech.speak(words, {
        language: 'ru-RU',
        voice: voiceRef.current,
        rate: 0.82,
        pitch: 1,
        volume: 1,
        onDone: () => {
          if (generation === speechGeneration.current && soundRef.current) {
            onDone?.();
          }
        },
      });
    } catch (error) {
      console.warn('Russian Colors Quiz speech:', error);
    }
  }, []);

  // Select an available Russian voice.
  useEffect(() => {
    let active = true;

    void Speech.getAvailableVoicesAsync().then(voices => {
      const russian = voices.filter(v =>
        v.language.toLowerCase().startsWith('ru-ru')
      );

      const alternatives = voices.filter(v =>
        v.language.toLowerCase().startsWith('ru')
      );

      const best =
        russian.find(v => v.quality === Speech.VoiceQuality.Enhanced) ??
        russian[0] ??
        alternatives.find(v => v.quality === Speech.VoiceQuality.Enhanced) ??
        alternatives[0];

      if (active) voiceRef.current = best?.identifier;
      if (!best) console.warn('No Russian voice installed.');
    }).catch(error => console.warn(error));

    return () => { active = false; };
  }, []);

  const questions =
    stage === 'detective' ? DETECTIVE :
    stage === 'objects' ? OBJECTS : SORTING;

  const question = stage === 'complete' ? null : questions[index];
  const prompt = question?.prompt ?? '';

  // Automatically introduce each question.
  useEffect(() => {
    if (stage === 'complete') return;

    setReady(false);
    stopSpeech();

    const timer = setTimeout(() => {
      setReady(true);
      void speak(prompt);
    }, 1700);

    return () => {
      clearTimeout(timer);
      stopSpeech();
    };
  }, [stage, index, prompt, speak, stopSpeech]);

  useEffect(() => {
    if (stage === 'complete') {
      void speak('Поздравляем! Ты закончил викторину о цветах!');
    }
  }, [stage, speak]);

  useEffect(() => () => {
    clearAdvance();
    stopSpeech();
  }, [clearAdvance, stopSpeech]);

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSoundOn(next);

    if (!next) stopSpeech();
    else if (ready && stage !== 'complete') void speak(prompt);
  }

  function resetAnswer() {
    setSelected(null);
    setFeedback('');
    setLocked(false);
    setReady(false);
  }

  function choose(color: ColorId) {
    if (!question || !ready || locked) return;

    setSelected(color);

    if (color !== question.answer) {
      setFeedback('❌ Попробуй ещё раз!');
      void speak('Попробуй ещё раз!');
      return;
    }

    setLocked(true);
    setFeedback('🌟 Молодец! Правильно!');
    clearAdvance();

    const advanceQuestion = () => {
      clearAdvance();
      resetAnswer();

      if (index < questions.length - 1) {
        setIndex(current => current + 1);
      } else if (stage === 'detective') {
        setStage('objects');
        setIndex(0);
      } else if (stage === 'objects') {
        setStage('sorting');
        setIndex(0);
      } else {
        setStage('complete');
        void saveQuizProgress();
      }
    };

    if (!soundRef.current) {
      advanceRef.current = setTimeout(advanceQuestion, 1500);
    } else {
      const finishPraise = () => {
        clearAdvance();
        advanceRef.current = setTimeout(advanceQuestion, 650);
      };

      advanceRef.current = setTimeout(advanceQuestion, 6500);
      void speak('Молодец! Правильно!', finishPraise);
    }
  }

  async function saveQuizProgress() {
    if (saveInFlight.current || progressSavedRef.current) return;

    saveInFlight.current = true;
    setSaving(true);
    setSaveError('');

    try {
      await completeQuiz({
        quizId: RUSSIAN_COLORS_QUIZ_ID,
        title: QUIZ_TITLE,
        score: TOTAL_QUESTIONS,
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

  function replay() {
    clearAdvance();
    stopSpeech();
    progressSavedRef.current = false;
    saveInFlight.current = false;
    setProgressSaved(false);
    setSaveError('');
    setSaving(false);
    resetAnswer();
    setIndex(0);
    setStage('detective');
  }

  function exit() {
    clearAdvance();
    stopSpeech();
    onExit();
  }

  function previous() {
    clearAdvance();
    stopSpeech();
    resetAnswer();

    if (stage === 'objects') {
      setStage('detective');
      setIndex(0);
    } else if (stage === 'sorting') {
      setStage('objects');
      setIndex(0);
    } else {
      exit();
    }
  }

  const progress =
    stage === 'complete' ? 15 :
    (stage === 'detective' ? 0 : stage === 'objects' ? 5 : 10) + index;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topRow}>
        <Pressable accessibilityRole="button" style={styles.backButton}
          onPress={stage === 'complete' || stage === 'detective' ? exit : previous}>
          <Text style={styles.backText}>
            ← {stage === 'complete' || stage === 'detective' ? 'Викторина' : 'Назад'}
          </Text>
        </Pressable>

        <Pressable accessibilityRole="button"
          style={[styles.soundButton, !soundOn && styles.muted]}
          onPress={toggleSound}>
          <Text style={styles.soundText}>
            {soundOn ? '🔊 Звук включён' : '🔇 Звук выключен'}
          </Text>
        </Pressable>
      </View>

      {stage === 'complete' ? (
        <>
          <View style={styles.completeCard}>
            <Text style={styles.completeEmoji}>🏆 🎨 🇷🇺</Text>
            <Text style={styles.completeTitle}>Чемпион цветов!</Text>
            <Text style={styles.completeMessage}>
              Молодец! Ты прошёл все три уровня викторины о цветах!
            </Text>
            <Text style={styles.stars}>⭐ ⭐ ⭐</Text>
            <Text style={styles.scoreText}>Score: {TOTAL_QUESTIONS} / {TOTAL_QUESTIONS}</Text>

            {saving && (
              <Text style={styles.savingText}>Saving your result...</Text>
            )}

            {progressSaved && (
              <View style={styles.savedBox}>
                <Text style={styles.savedTitle}>✓ Progress saved successfully!</Text>
                <Text style={styles.savedDescription}>
                  Your Russian Colors Quiz result has been recorded.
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
            style={[styles.primaryButton, saving && styles.disabled]}
            onPress={replay}
            disabled={saving}
          >
            <Text style={styles.primaryText}>🔄 Играть снова</Text>
          </Pressable>

          <Pressable
            style={[styles.finishButton, saving && styles.disabled]}
            onPress={exit}
            disabled={saving}
          >
            <Text style={styles.finishText}>Закончить ✓</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.header}>
            <Text style={styles.headerEmoji}>🇷🇺 🎨 🌈</Text>
            <Text style={styles.headerTitle}>Викторина о цветах</Text>
            <Text style={styles.headerSubtitle}>{TITLES[stage]}</Text>
          </View>

          <View style={styles.progressCard}>
            <Text style={styles.progressText}>
              Уровень {stage === 'detective' ? 1 : stage === 'objects' ? 2 : 3} из 3
              {' · '}Вопрос {index + 1} из 5
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(progress / 15) * 100}%` }]} />
            </View>
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.questionEmoji}>
              {stage === 'detective' ? '🔎' : stage === 'objects' ? '🧩' : '🧺'}
            </Text>

            <Text style={styles.questionText}>
              {ready ? prompt : 'Приготовься...'}
            </Text>

            {stage === 'sorting' && ready &&
              <Text style={styles.sortingObject}>{question?.emoji}</Text>
            }

            <Text style={styles.readyText}>
              {ready ? 'Твой ход!' : 'Внимательно слушай вопрос.'}
            </Text>

            <Pressable accessibilityRole="button"
              disabled={!ready || !soundOn}
              style={[styles.listenButton, (!ready || !soundOn) && styles.disabled]}
              onPress={() => void speak(prompt)}>
              <Text style={styles.listenText}>🔊 Послушать ещё</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>
            {stage === 'objects'
              ? 'Выбери правильный предмет 👇'
              : stage === 'sorting'
                ? 'Выбери правильную корзину 👇'
                : 'Выбери правильный цвет 👇'}
          </Text>

          <View style={styles.grid}>
            {question?.choices.map(id => {
              const color = COLORS[id];
              const chosen = selected === id;

              return (
                <Pressable
                  key={`${stage}-${index}-${id}`}
                  accessibilityRole="button"
                  accessibilityLabel={stage === 'objects'
                    ? `${color.example}, ${color.russian}`
                    : color.russian}
                  disabled={!ready || locked}
                  onPress={() => choose(id)}
                  style={({ pressed }) => [
                    styles.choiceCard,
                    chosen && (id === question.answer ? styles.correct : styles.incorrect),
                    pressed && styles.pressed,
                    (!ready || locked) && styles.disabledChoice,
                  ]}
                >
                  {stage === 'objects' ? (
                    <>
                      <Text style={styles.objectEmoji}>{color.emoji}</Text>
                      <Text style={styles.choiceLabel}>{color.example}</Text>
                    </>
                  ) : (
                    <>
                      {stage === 'sorting' && <Text style={styles.basket}>🧺</Text>}
                      <View style={[
                        styles.swatch,
                        {
                          backgroundColor: color.hex,
                          borderColor: id === 'white' ? '#C3CAD5' : color.hex,
                        },
                      ]} />
                      {stage === 'sorting' &&
                        <Text style={styles.choiceLabel}>{color.russian}</Text>
                      }
                    </>
                  )}
                </Pressable>
              );
            })}
          </View>

          {!!feedback && (
            <View style={styles.feedbackCard}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          )}

          <View style={styles.tipCard}>
            <Text style={styles.tipText}>
              🌟 Слушай вопрос по-русски и выбери правильный ответ!
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 48 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18, gap: 8 },
  backButton: { backgroundColor: C.blue, borderRadius: 17, paddingHorizontal: 18, paddingVertical: 13 },
  backText: { color: C.primary, fontWeight: '800', fontSize: 15 },
  soundButton: { backgroundColor: '#DDF7E5', borderRadius: 17, paddingHorizontal: 13, paddingVertical: 13 },
  muted: { backgroundColor: '#F0EAF5' },
  soundText: { fontSize: 12, fontWeight: '800', color: C.text },
  header: { backgroundColor: '#DDEBFF', borderRadius: 27, padding: 21, alignItems: 'center', marginBottom: 18 },
  headerEmoji: { fontSize: 40, marginBottom: 8 },
  headerTitle: { fontSize: 25, fontWeight: '800', color: C.text, textAlign: 'center' },
  headerSubtitle: { fontSize: 16, color: C.textSecondary, marginTop: 8 },
  progressCard: { backgroundColor: '#FFF0C7', padding: 18, borderRadius: 20, marginBottom: 18 },
  progressText: { textAlign: 'center', color: C.text, fontSize: 14, fontWeight: '800' },
  track: { height: 12, borderRadius: 8, backgroundColor: C.white, overflow: 'hidden', marginTop: 11 },
  fill: { height: '100%', backgroundColor: '#43A866', borderRadius: 8 },
  questionCard: { backgroundColor: '#FFE5EF', borderRadius: 26, padding: 22, alignItems: 'center', marginBottom: 22 },
  questionEmoji: { fontSize: 38, marginBottom: 10 },
  questionText: { fontSize: 24, fontWeight: '800', color: C.text, textAlign: 'center', minHeight: 62 },
  readyText: { fontSize: 14, color: C.textSecondary, marginTop: 6, marginBottom: 14 },
  sortingObject: { fontSize: 72, marginVertical: 10 },
  listenButton: { backgroundColor: C.primary, borderRadius: 17, paddingHorizontal: 20, paddingVertical: 13 },
  listenText: { fontSize: 15, fontWeight: '800', color: C.white },
  disabled: { opacity: 0.45 },
  sectionTitle: { fontSize: 19, color: C.text, fontWeight: '800', textAlign: 'center', marginBottom: 16 },
  grid: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 12 },
  choiceCard: { width: '48%', minHeight: 142, borderRadius: 23, backgroundColor: C.white, borderWidth: 3, borderColor: 'transparent', padding: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  swatch: { width: 78, height: 78, borderRadius: 39, borderWidth: 2 },
  basket: { fontSize: 28, marginBottom: 5 },
  objectEmoji: { fontSize: 66, marginBottom: 7 },
  choiceLabel: { color: C.text, fontSize: 15, fontWeight: '800', textAlign: 'center', marginTop: 6 },
  correct: { borderColor: '#2FA85A', backgroundColor: '#E6F9EA' },
  incorrect: { borderColor: '#EA6676', backgroundColor: '#FFF0F1' },
  pressed: { opacity: 0.8 },
  disabledChoice: { opacity: 0.78 },
  feedbackCard: { backgroundColor: '#FFF0C7', borderRadius: 19, padding: 17, alignItems: 'center', marginBottom: 16 },
  feedbackText: { color: C.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  tipCard: { backgroundColor: '#E9E1FF', borderRadius: 19, padding: 16 },
  tipText: { color: C.text, textAlign: 'center', lineHeight: 22, fontSize: 14 },
  completeCard: { backgroundColor: '#FFF0C7', borderRadius: 28, padding: 28, alignItems: 'center', marginTop: 25, marginBottom: 22 },
  completeEmoji: { fontSize: 52, marginBottom: 16 },
  completeTitle: { fontSize: 26, fontWeight: '800', color: C.text, textAlign: 'center', marginBottom: 15 },
  completeMessage: { fontSize: 17, color: C.textSecondary, textAlign: 'center', lineHeight: 25 },
  stars: { fontSize: 35, marginTop: 20 },
  primaryButton: { backgroundColor: C.primary, borderRadius: 18, padding: 17, alignItems: 'center', marginBottom: 15 },
  primaryText: { color: C.white, fontWeight: '800', fontSize: 16 },
  finishButton: { backgroundColor: C.blue, borderRadius: 18, padding: 17, alignItems: 'center' },
  finishText: { color: C.primary, fontWeight: '800', fontSize: 16 },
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

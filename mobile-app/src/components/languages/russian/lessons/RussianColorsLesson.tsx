import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { completeLesson } from '@/services/progress';

// Ten beginner-friendly Russian color words and complete example sentences.
type RussianCard = {
  word: string;
  english: string;
  hex: string;
  note: string;
  transliteration: string;
  example: string;
  exampleEnglish: string;
};

const LESSON_ID = '6b1c031da74a5e248537dfb3';

const CARDS: RussianCard[] = [
  { word: 'красный', english: 'Red', hex: '#EF5350', note: 'The color of a ripe apple.', transliteration: 'krasnyy', example: 'Яблоко красное.', exampleEnglish: 'The apple is red.' },
  { word: 'синий', english: 'Blue', hex: '#4285F4', note: 'The color of the sky.', transliteration: 'siniy', example: 'Небо синее.', exampleEnglish: 'The sky is blue.' },
  { word: 'жёлтый', english: 'Yellow', hex: '#F6D54A', note: 'The color of a banana.', transliteration: 'zhyoltyy', example: 'Банан жёлтый.', exampleEnglish: 'The banana is yellow.' },
  { word: 'зелёный', english: 'Green', hex: '#43B96C', note: 'The color of grass.', transliteration: 'zelyonyy', example: 'Трава зелёная.', exampleEnglish: 'The grass is green.' },
  { word: 'оранжевый', english: 'Orange', hex: '#F59639', note: 'The color of an orange.', transliteration: 'oranzhevyy', example: 'Апельсин оранжевый.', exampleEnglish: 'The orange is orange.' },
  { word: 'фиолетовый', english: 'Purple', hex: '#965ACF', note: 'The color of some flowers.', transliteration: 'fioletovyy', example: 'Цветок фиолетовый.', exampleEnglish: 'The flower is purple.' },
  { word: 'розовый', english: 'Pink', hex: '#F29BC5', note: 'The color of some roses.', transliteration: 'rozovyy', example: 'Роза розовая.', exampleEnglish: 'The rose is pink.' },
  { word: 'чёрный', english: 'Black', hex: '#292B33', note: 'The color of the night sky.', transliteration: 'chyornyy', example: 'Кот чёрный.', exampleEnglish: 'The cat is black.' },
  { word: 'белый', english: 'White', hex: '#FFFFFF', note: 'The color of snow.', transliteration: 'belyy', example: 'Снег белый.', exampleEnglish: 'The snow is white.' },
  { word: 'коричневый', english: 'Brown', hex: '#94623E', note: 'The color of a teddy bear.', transliteration: 'korichnevyy', example: 'Медведь коричневый.', exampleEnglish: 'The bear is brown.' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

export default function RussianColorsLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const current = CARDS[index];

  const narrationId = useRef(0);
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);

  function stopNarration() {
    narrationId.current += 1;
    if (pauseTimer.current !== null) {
      clearTimeout(pauseTimer.current);
      pauseTimer.current = null;
    }
    void Speech.stop();
  }

  function speakCurrent() {
    stopNarration();
    if (!soundOn || finished) return;
    const id = narrationId.current;
    // Speak Russian words and sentences directly in Russian.
    Speech.speak(current.word, {
      language: 'ru-RU',
      rate: 0.72,
      pitch: 1,
      onDone: () => {
        if (id !== narrationId.current) return;
        pauseTimer.current = setTimeout(() => {
          pauseTimer.current = null;
          if (id !== narrationId.current) return;
          Speech.speak(current.example, {
            language: 'ru-RU',
            rate: 0.77,
            pitch: 1,
          });
        }, 850);
      },
    });
  }

  useEffect(() => {
    if (finished || !soundOn) {
      stopNarration();
      return;
    }
    const timer = setTimeout(speakCurrent, 350);
    return () => {
      clearTimeout(timer);
      stopNarration();
    };
  }, [index, soundOn, finished]);

  async function finishLesson() {
    if (savingRef.current || finished) return;

    stopNarration();
    savingRef.current = true;
    setSaving(true);

    try {
      await completeLesson(LESSON_ID, 'Colors Lesson');
      setSaveMessage('Progress saved successfully!');
      setFinished(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Please try again.';
      Alert.alert('Progress not saved', message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function goBack() {
    stopNarration();
    if (router.canGoBack()) router.back();
    else {
      router.replace({
        pathname: '/mary/categories',
        params: { language: 'russian', activity: 'lessons' },
      });
    }
  }

  function next() {
    stopNarration();
    if (index === CARDS.length - 1) {
      void finishLesson();
    } else {
      setIndex(i => i + 1);
    }
  }

  function previous() {
    stopNarration();
    setIndex(i => Math.max(0, i - 1));
  }

  function replay() {
    stopNarration();
    setIndex(0);
    setSaveMessage('');
    setFinished(false);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.smallButton}
            onPress={goBack}
          >
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.smallButton}
            onPress={() => {
              stopNarration();
              setSoundOn(v => !v);
            }}
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>РУССКИЙ • RUSSIAN</Text>
        <Text style={styles.heading}>Цвета 🎨</Text>
        <Text style={styles.subtitle}>
          Russian Colors • Learn 10 beautiful colors!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🌟</Text>
            <Text style={styles.word}>Молодец!</Text>
            <Text style={styles.english}>
              Amazing! You learned all {CARDS.length} colors!
            </Text>
            <Text style={styles.successMessage}>{saveMessage}</Text>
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
              <Text style={styles.secondaryText}>Back to Categories</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                Card {index + 1} of {CARDS.length}
              </Text>
              <Text style={styles.progressText}>
                {Math.round(((index + 1) / CARDS.length) * 100)}%
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${((index + 1) / CARDS.length) * 100}%` },
                ]}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.kind}>🎨 COLOR EXPLORER</Text>
              <View style={styles.characterCircle}>
                <View
                  accessibilityLabel={`${current.english} color swatch`}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: current.hex },
                  ]}
                />
              </View>
              <Text style={styles.letterHint}>
                {current.transliteration}
              </Text>
              <Text style={styles.word}>{current.word}</Text>
              <Text style={styles.english}>{current.english}</Text>
              <Text style={styles.note}>{current.note}</Text>
              <View style={styles.exampleBox}>
                <Text style={styles.exampleTitle}>Try this example</Text>
                <Text style={styles.exampleRussian}>
                  {current.example}
                </Text>
                <Text style={styles.exampleEnglish}>
                  {current.exampleEnglish}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.listenButton}
                onPress={speakCurrent}
              >
                <Text style={styles.listenText}>🔊 Hear Russian</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.navigation}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={index === 0 || saving}
                style={[
                  styles.secondaryButton,
                  styles.navButton,
                  (index === 0 || saving) && styles.disabled,
                ]}
                onPress={previous}
              >
                <Text style={styles.secondaryText}>← Previous</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={saving}
                style={[
                  styles.primaryButton,
                  styles.navButton,
                  saving && styles.disabled,
                ]}
                onPress={next}
              >
                <Text style={styles.primaryText}>
                  {saving
                    ? 'Saving...'
                    : index === CARDS.length - 1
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
  safe: { flex: 1, backgroundColor: BACKGROUND },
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
    letterSpacing: 1.2,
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
  progressText: { color: '#6C6282', fontWeight: '700' },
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
  kind: {
    fontSize: 12,
    fontWeight: '900',
    color: PURPLE,
    letterSpacing: 1.5,
  },
  characterCircle: {
    minHeight: 138,
    minWidth: 138,
    padding: 18,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E9DDFF',
    marginTop: 16,
  },
  colorSwatch: {
    width: 100,
    height: 100,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#CEC5D8',
  },
  letterHint: {
    fontSize: 23,
    color: DARK,
    fontWeight: '800',
    marginTop: 12,
  },
  celebration: { fontSize: 60, marginVertical: 24 },
  word: {
    fontSize: 27,
    color: DARK,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
  },
  english: {
    fontSize: 17,
    color: '#7C728E',
    textAlign: 'center',
    marginTop: 7,
  },
  note: {
    textAlign: 'center',
    color: '#655B76',
    fontSize: 14,
    marginTop: 12,
    lineHeight: 21,
  },
  exampleBox: {
    backgroundColor: '#F6F2FF',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: 'center',
    width: '100%',
    marginTop: 18,
  },
  exampleTitle: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 12,
  },
  exampleRussian: {
    fontSize: 24,
    color: DARK,
    fontWeight: '900',
    marginTop: 6,
  },
  exampleEnglish: {
    fontSize: 13,
    color: '#7C728E',
    marginTop: 4,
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
  successMessage: {
    color: '#25834A',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 14,
    textAlign: 'center',
  },
  navigation: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  navButton: { flex: 1 },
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
  disabled: { opacity: 0.4 },
});

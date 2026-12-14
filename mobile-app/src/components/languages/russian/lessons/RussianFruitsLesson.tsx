import React, { useEffect, useRef, useState } from 'react';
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
import { completeLesson } from '@/services/progress';

// Ten beginner-friendly Russian fruits with matching illustrations and example sentences.
type RussianCard = {
  word: string;
  english: string;
  emoji: string;
  note: string;
  transliteration: string;
  example: string;
  exampleEnglish: string;
};

const CARDS: RussianCard[] = [
  { word: "яблоко", english: "Apple", emoji: "🍎", note: "A crunchy fruit that can be red or green.", transliteration: "yabloko", example: "Это яблоко.", exampleEnglish: "This is an apple." },
  { word: "банан", english: "Banana", emoji: "🍌", note: "A long yellow fruit.", transliteration: "banan", example: "Банан жёлтый.", exampleEnglish: "The banana is yellow." },
  { word: "апельсин", english: "Orange", emoji: "🍊", note: "A juicy citrus fruit.", transliteration: "apel'sin", example: "Апельсин оранжевый.", exampleEnglish: "The orange is orange." },
  { word: "клубника", english: "Strawberry", emoji: "🍓", note: "A small sweet red berry.", transliteration: "klubnika", example: "Клубника красная.", exampleEnglish: "The strawberry is red." },
  { word: "виноград", english: "Grapes", emoji: "🍇", note: "Small fruits that grow in bunches.", transliteration: "vinograd", example: "Виноград сладкий.", exampleEnglish: "The grapes are sweet." },
  { word: "арбуз", english: "Watermelon", emoji: "🍉", note: "A big fruit with a juicy red middle.", transliteration: "arbuz", example: "Арбуз большой.", exampleEnglish: "The watermelon is big." },
  { word: "груша", english: "Pear", emoji: "🍐", note: "A sweet fruit with a round bottom.", transliteration: "grusha", example: "Груша сладкая.", exampleEnglish: "The pear is sweet." },
  { word: "ананас", english: "Pineapple", emoji: "🍍", note: "A tropical fruit with a spiky skin.", transliteration: "ananas", example: "Ананас вкусный.", exampleEnglish: "The pineapple is tasty." },
  { word: "вишня", english: "Cherry", emoji: "🍒", note: "A small red stone fruit.", transliteration: "vishnya", example: "Вишня красная.", exampleEnglish: "The cherry is red." },
  { word: "персик", english: "Peach", emoji: "🍑", note: "A soft, fuzzy fruit.", transliteration: "persik", example: "Персик сочный.", exampleEnglish: "The peach is juicy." },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

// Exact Russian Fruits lesson ID registered in the backend.
const RUSSIAN_FRUITS_LESSON_ID = '6b1c031ea74a5e248537dfb5';

export default function RussianFruitsLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const current = CARDS[index];
  const savingRef = useRef(false);

  const narrationId = useRef(0);
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      language: 'ru-RU', rate: 0.72, pitch: 1,
      onDone: () => {
        if (id !== narrationId.current) return;
        pauseTimer.current = setTimeout(() => {
          pauseTimer.current = null;
          if (id !== narrationId.current) return;
          Speech.speak(current.example, { language: 'ru-RU', rate: 0.77, pitch: 1 });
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

  function goBack() {
    stopNarration();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/mary/categories', params: { language: 'russian', activity: 'lessons' } });
  }

  async function finishLesson() {
    if (savingRef.current || saved) return;

    savingRef.current = true;
    setSaving(true);
    setSaveError('');

    try {
      await completeLesson(RUSSIAN_FRUITS_LESSON_ID, 'Fruits Lesson');
      setSaved(true);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Progress could not be saved. Please try again.'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function next() {
    stopNarration();
    if (index === CARDS.length - 1) {
      setFinished(true);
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
    setFinished(false);
    setSaved(false);
    setSaveError('');
    setSaving(false);
    savingRef.current = false;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <TouchableOpacity accessibilityRole="button" style={styles.smallButton} onPress={goBack}>
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.smallButton} onPress={() => {
            stopNarration();
            setSoundOn(v => !v);
          }}>
            <Text style={styles.smallButtonText}>{soundOn ? '🔊 Sound On' : '🔇 Sound Off'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>РУССКИЙ • RUSSIAN</Text>
        <Text style={styles.heading}>Фрукты 🍎</Text>
        <Text style={styles.subtitle}>Russian Fruits • Learn 10 tasty fruits!</Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🌟</Text>
            <Text style={styles.word}>Молодец!</Text>
            <Text style={styles.english}>Amazing! You learned all {CARDS.length} fruits!</Text>

            {saving && (
              <Text style={styles.progressStatus}>Saving your progress...</Text>
            )}

            {saved && (
              <View style={styles.successBox}>
                <Text style={styles.successText}>✓ Progress saved successfully!</Text>
                <Text style={styles.successSubText}>Your Russian Fruits lesson has been completed.</Text>
              </View>
            )}

            {!!saveError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>Progress not saved.</Text>
                <Text style={styles.errorDescription}>{saveError}</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.retryButton}
                  onPress={() => void finishLesson()}
                  disabled={saving}
                >
                  <Text style={styles.primaryText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={replay}>
              <Text style={styles.primaryText}>🔁 Learn Again</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={goBack}>
              <Text style={styles.secondaryText}>Back to Categories</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>Card {index + 1} of {CARDS.length}</Text>
              <Text style={styles.progressText}>{Math.round(((index + 1) / CARDS.length) * 100)}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${((index + 1) / CARDS.length) * 100}%` }]} />
            </View>

            <View style={styles.card}>
              <Text style={styles.kind}>{'🍓 FRUIT EXPLORER'}</Text>
              <View style={styles.characterCircle}>
                <Text accessibilityLabel={`${current.english} fruit`} style={styles.fruitEmoji}>
                  {current.emoji}
                </Text>
              </View>
              <Text style={styles.letterHint}>{current.transliteration}</Text>
              <Text style={styles.word}>{current.word}</Text>
              <Text style={styles.english}>{current.english}</Text>
              <Text style={styles.note}>{current.note}</Text>
              <View style={styles.exampleBox}>
                <Text style={styles.exampleTitle}>Try this example</Text>
                <Text style={styles.exampleRussian}>{current.example}</Text>
                <Text style={styles.exampleEnglish}>{current.exampleEnglish}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" style={styles.listenButton} onPress={speakCurrent}>
                <Text style={styles.listenText}>🔊 Hear Russian</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.navigation}>
              <TouchableOpacity accessibilityRole="button" disabled={index === 0}
                style={[styles.secondaryButton, styles.navButton, index === 0 && styles.disabled]} onPress={previous}>
                <Text style={styles.secondaryText}>← Previous</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={[styles.primaryButton, styles.navButton, saving && styles.disabled]} onPress={next} disabled={saving}>
                <Text style={styles.primaryText}>{saving ? 'Saving...' : index === CARDS.length - 1 ? 'Finish 🎉' : 'Next →'}</Text>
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
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 26 },
  smallButton: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18 },
  smallButtonText: { color: PURPLE, fontSize: 14, fontWeight: '700' },
  eyebrow: { color: PURPLE, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center', fontSize: 12 },
  heading: { color: DARK, fontWeight: '900', textAlign: 'center', fontSize: 29, marginTop: 8 },
  subtitle: { color: '#766E8D', textAlign: 'center', fontSize: 15, marginTop: 8, marginBottom: 24 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  progressText: { color: '#6C6282', fontWeight: '700' },
  track: { backgroundColor: '#E1D8F7', height: 11, borderRadius: 12, overflow: 'hidden', marginBottom: 22 },
  fill: { backgroundColor: '#8C71D9', height: '100%', borderRadius: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 30, paddingHorizontal: 22, paddingVertical: 28, alignItems: 'center', shadowColor: '#9276CA', shadowOpacity: 0.11, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  kind: { fontSize: 12, fontWeight: '900', color: PURPLE, letterSpacing: 1.5 },
  characterCircle: { minHeight: 138, minWidth: 138, padding: 18, borderRadius: 34, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E9DDFF', marginTop: 16 },
  fruitEmoji: { fontSize: 85, textAlign: 'center' },
  letterHint: { fontSize: 23, color: DARK, fontWeight: '800', marginTop: 12 },
  emoji: { fontSize: 56, marginTop: 14 },
  celebration: { fontSize: 60, marginVertical: 24 },
  word: { fontSize: 27, color: DARK, fontWeight: '900', textAlign: 'center', marginTop: 4 },
  english: { fontSize: 17, color: '#7C728E', textAlign: 'center', marginTop: 7 },
  note: { textAlign: 'center', color: '#655B76', fontSize: 14, marginTop: 12, lineHeight: 21 },
  exampleBox: { backgroundColor: '#F6F2FF', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 18 },
  exampleTitle: { color: PURPLE, fontWeight: '800', fontSize: 12 },
  exampleRussian: { fontSize: 24, color: DARK, fontWeight: '900', marginTop: 6 },
  exampleEnglish: { fontSize: 13, color: '#7C728E', marginTop: 4 },
  listenButton: { backgroundColor: '#E8F4FF', paddingHorizontal: 25, paddingVertical: 15, borderRadius: 20, marginTop: 24 },
  listenText: { color: '#3064B0', fontWeight: '800', fontSize: 17 },
  navigation: { flexDirection: 'row', gap: 12, marginTop: 18 },
  navButton: { flex: 1 },
  primaryButton: { backgroundColor: PURPLE, paddingVertical: 17, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 14 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  secondaryButton: { backgroundColor: '#E9DFFB', paddingVertical: 17, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 14 },
  secondaryText: { color: PURPLE, fontWeight: '800', fontSize: 16 },
  disabled: { opacity: 0.4 },
  progressStatus: { color: PURPLE, fontWeight: '700', marginTop: 18 },
  successBox: {
    backgroundColor: '#E5F7EA',
    padding: 16,
    borderRadius: 18,
    width: '100%',
    marginTop: 20,
    alignItems: 'center',
  },
  successText: { color: '#20743B', fontSize: 15, fontWeight: '800' },
  successSubText: {
    color: '#39784B',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
  },
  errorBox: {
    backgroundColor: '#FFF0F0',
    padding: 16,
    borderRadius: 18,
    width: '100%',
    marginTop: 20,
    alignItems: 'center',
  },
  errorText: { color: '#B42318', fontWeight: '900', fontSize: 16 },
  errorDescription: {
    color: '#8F2929',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: PURPLE,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 15,
    marginTop: 14,
  },
});

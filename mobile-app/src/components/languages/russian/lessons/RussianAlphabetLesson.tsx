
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

type RussianCard = {
  upper: string;
  lower: string;
  sound: string;
  word: string;
  english: string;
  emoji: string;
  note: string;
  example: string;
  exampleEnglish: string;
};

const CARDS: RussianCard[] = [
  { upper: 'А', lower: 'а', sound: 'a', word: 'арбуз', english: 'Watermelon', emoji: '🍉', note: 'Letter А (а) • Sound clue: a. English is only an approximate guide.', example: 'Это арбуз.', exampleEnglish: 'This is a watermelon.' },
  { upper: 'Б', lower: 'б', sound: 'b', word: 'банан', english: 'Banana', emoji: '🍌', note: 'Letter Б (б) • Sound clue: b. English is only an approximate guide.', example: 'Это банан.', exampleEnglish: 'This is a banana.' },
  { upper: 'В', lower: 'в', sound: 'v', word: 'вода', english: 'Water', emoji: '💧', note: 'Letter В (в) • Sound clue: v. English is only an approximate guide.', example: 'Это вода.', exampleEnglish: 'This is water.' },
  { upper: 'Г', lower: 'г', sound: 'g', word: 'гриб', english: 'Mushroom', emoji: '🍄', note: 'Letter Г (г) • Sound clue: g. English is only an approximate guide.', example: 'Это гриб.', exampleEnglish: 'This is a mushroom.' },
  { upper: 'Д', lower: 'д', sound: 'd', word: 'дом', english: 'House', emoji: '🏠', note: 'Letter Д (д) • Sound clue: d. English is only an approximate guide.', example: 'Это дом.', exampleEnglish: 'This is a house.' },
  { upper: 'Е', lower: 'е', sound: 'ye', word: 'ель', english: 'Fir tree', emoji: '🌲', note: 'Letter Е (е) • Sound clue: ye. English is only an approximate guide.', example: 'Это ель.', exampleEnglish: 'This is a fir tree.' },
  { upper: 'Ё', lower: 'ё', sound: 'yo', word: 'ёж', english: 'Hedgehog', emoji: '🦔', note: 'Letter Ё (ё) • Sound clue: yo. English is only an approximate guide.', example: 'Это ёж.', exampleEnglish: 'This is a hedgehog.' },
  { upper: 'Ж', lower: 'ж', sound: 'zh', word: 'жук', english: 'Beetle', emoji: '🐞', note: 'Letter Ж (ж) • Sound clue: zh. English is only an approximate guide.', example: 'Это жук.', exampleEnglish: 'This is a beetle.' },
  { upper: 'З', lower: 'з', sound: 'z', word: 'заяц', english: 'Hare', emoji: '🐇', note: 'Letter З (з) • Sound clue: z. English is only an approximate guide.', example: 'Это заяц.', exampleEnglish: 'This is a hare.' },
  { upper: 'И', lower: 'и', sound: 'ee', word: 'игра', english: 'Game', emoji: '🎮', note: 'Letter И (и) • Sound clue: ee. English is only an approximate guide.', example: 'Это игра.', exampleEnglish: 'This is a game.' },
  { upper: 'Й', lower: 'й', sound: 'short y', word: 'йогурт', english: 'Yogurt', emoji: '🥛', note: 'Letter Й (й) • Sound clue: short y. English is only an approximate guide.', example: 'Это йогурт.', exampleEnglish: 'This is yogurt.' },
  { upper: 'К', lower: 'к', sound: 'k', word: 'кот', english: 'Cat', emoji: '🐱', note: 'Letter К (к) • Sound clue: k. English is only an approximate guide.', example: 'Это кот.', exampleEnglish: 'This is a cat.' },
  { upper: 'Л', lower: 'л', sound: 'l', word: 'лев', english: 'Lion', emoji: '🦁', note: 'Letter Л (л) • Sound clue: l. English is only an approximate guide.', example: 'Это лев.', exampleEnglish: 'This is a lion.' },
  { upper: 'М', lower: 'м', sound: 'm', word: 'мяч', english: 'Ball', emoji: '⚽', note: 'Letter М (м) • Sound clue: m. English is only an approximate guide.', example: 'Это мяч.', exampleEnglish: 'This is a ball.' },
  { upper: 'Н', lower: 'н', sound: 'n', word: 'нос', english: 'Nose', emoji: '👃', note: 'Letter Н (н) • Sound clue: n. English is only an approximate guide.', example: 'Это нос.', exampleEnglish: 'This is a nose.' },
  { upper: 'О', lower: 'о', sound: 'o', word: 'окно', english: 'Window', emoji: '🪟', note: 'Letter О (о) • Sound clue: o. English is only an approximate guide.', example: 'Это окно.', exampleEnglish: 'This is a window.' },
  { upper: 'П', lower: 'п', sound: 'p', word: 'папа', english: 'Dad', emoji: '👨', note: 'Letter П (п) • Sound clue: p. English is only an approximate guide.', example: 'Это папа.', exampleEnglish: 'This is dad.' },
  { upper: 'Р', lower: 'р', sound: 'rolled r', word: 'рыба', english: 'Fish', emoji: '🐟', note: 'Letter Р (р) • Sound clue: rolled r. English is only an approximate guide.', example: 'Это рыба.', exampleEnglish: 'This is a fish.' },
  { upper: 'С', lower: 'с', sound: 's', word: 'солнце', english: 'Sun', emoji: '☀️', note: 'Letter С (с) • Sound clue: s. English is only an approximate guide.', example: 'Это солнце.', exampleEnglish: 'This is the sun.' },
  { upper: 'Т', lower: 'т', sound: 't', word: 'тигр', english: 'Tiger', emoji: '🐯', note: 'Letter Т (т) • Sound clue: t. English is only an approximate guide.', example: 'Это тигр.', exampleEnglish: 'This is a tiger.' },
  { upper: 'У', lower: 'у', sound: 'oo', word: 'утка', english: 'Duck', emoji: '🦆', note: 'Letter У (у) • Sound clue: oo. English is only an approximate guide.', example: 'Это утка.', exampleEnglish: 'This is a duck.' },
  { upper: 'Ф', lower: 'ф', sound: 'f', word: 'флаг', english: 'Flag', emoji: '🚩', note: 'Letter Ф (ф) • Sound clue: f. English is only an approximate guide.', example: 'Это флаг.', exampleEnglish: 'This is a flag.' },
  { upper: 'Х', lower: 'х', sound: 'kh', word: 'хлеб', english: 'Bread', emoji: '🍞', note: 'Letter Х (х) • Sound clue: kh. English is only an approximate guide.', example: 'Это хлеб.', exampleEnglish: 'This is bread.' },
  { upper: 'Ц', lower: 'ц', sound: 'ts', word: 'цветок', english: 'Flower', emoji: '🌸', note: 'Letter Ц (ц) • Sound clue: ts. English is only an approximate guide.', example: 'Это цветок.', exampleEnglish: 'This is a flower.' },
  { upper: 'Ч', lower: 'ч', sound: 'ch', word: 'часы', english: 'Clock', emoji: '⏰', note: 'Letter Ч (ч) • Sound clue: ch. English is only an approximate guide.', example: 'Это часы.', exampleEnglish: 'This is a clock.' },
  { upper: 'Ш', lower: 'ш', sound: 'sh', word: 'шар', english: 'Balloon', emoji: '🎈', note: 'Letter Ш (ш) • Sound clue: sh. English is only an approximate guide.', example: 'Это шар.', exampleEnglish: 'This is a balloon.' },
  { upper: 'Щ', lower: 'щ', sound: 'soft sh', word: 'щётка', english: 'Brush', emoji: '🪥', note: 'Letter Щ (щ) • Sound clue: soft sh. English is only an approximate guide.', example: 'Это щётка.', exampleEnglish: 'This is a brush.' },
  { upper: 'Ъ', lower: 'ъ', sound: 'hard sign', word: 'подъезд', english: 'Entrance', emoji: '🚪', note: 'The hard sign (ъ) separates sounds. It has no sound of its own.', example: 'Это подъезд.', exampleEnglish: 'This is an entrance.' },
  { upper: 'Ы', lower: 'ы', sound: 'hard i', word: 'сыр', english: 'Cheese', emoji: '🧀', note: 'Letter Ы (ы) • Sound clue: hard i. English is only an approximate guide.', example: 'Это сыр.', exampleEnglish: 'This is cheese.' },
  { upper: 'Ь', lower: 'ь', sound: 'soft sign', word: 'конь', english: 'Horse', emoji: '🐴', note: 'The soft sign (ь) softens the consonant before it. It has no sound of its own.', example: 'Это конь.', exampleEnglish: 'This is a horse.' },
  { upper: 'Э', lower: 'э', sound: 'e', word: 'эхо', english: 'Echo', emoji: '🔊', note: 'Letter Э (э) • Sound clue: e. English is only an approximate guide.', example: 'Это эхо.', exampleEnglish: 'This is an echo.' },
  { upper: 'Ю', lower: 'ю', sound: 'yu', word: 'юла', english: 'Spinning top', emoji: '🌀', note: 'Letter Ю (ю) • Sound clue: yu. English is only an approximate guide.', example: 'Это юла.', exampleEnglish: 'This is a spinning top.' },
  { upper: 'Я', lower: 'я', sound: 'ya', word: 'яблоко', english: 'Apple', emoji: '🍎', note: 'Letter Я (я) • Sound clue: ya. English is only an approximate guide.', example: 'Это яблоко.', exampleEnglish: 'This is an apple.' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

export default function RussianAlphabetLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);

  const current = CARDS[index];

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

  function goBack() {
    stopNarration();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: {
          language: 'russian',
          activity: 'lessons',
        },
      });
    }
  }

  async function saveProgress() {
    await completeLesson(
      '6b1c031da74a5e248537dfaf',
      'Alphabet Lesson'
    );
  }

  async function next() {
    stopNarration();

    if (index !== CARDS.length - 1) {
      setIndex((i) => i + 1);
      return;
    }

    if (saving || finished) return;

    setSaving(true);

    try {
      await saveProgress();
      setFinished(true);
    } catch (error) {
      Alert.alert(
        'Progress not saved',
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  function previous() {
    stopNarration();
    setIndex((i) => Math.max(0, i - 1));
  }

  function replay() {
    stopNarration();
    setIndex(0);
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
              setSoundOn((v) => !v);
            }}
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>РУССКИЙ • RUSSIAN</Text>
        <Text style={styles.heading}>Русский алфавит 🔤</Text>
        <Text style={styles.subtitle}>
          Russian Alphabet • 33 Cyrillic letters and beginner words!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🌟</Text>

            <Text style={styles.word}>Молодец!</Text>

            <Text style={styles.english}>
              Amazing! You learned all {CARDS.length} Russian letters!
            </Text>

            <Text style={styles.savedMessage}>
              Progress saved successfully!
            </Text>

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
                  {
                    width: `${((index + 1) / CARDS.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.kind}>🔤 LETTER & WORD</Text>

              <View style={styles.characterCircle}>
                <Text style={styles.letter}>{current.upper}</Text>
              </View>

              <Text style={styles.letterHint}>
                {current.lower} • {current.sound}
              </Text>

              <Text style={styles.emoji}>{current.emoji}</Text>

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
                  index === 0 && styles.disabled,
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
  kind: {
    fontSize: 12,
    fontWeight: '900',
    color: PURPLE,
    letterSpacing: 1.5,
  },
  characterCircle: {
    minHeight: 132,
    minWidth: 132,
    paddingHorizontal: 10,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E9DDFF',
    marginTop: 16,
  },
  letter: {
    fontSize: 68,
    color: PURPLE,
    fontWeight: '800',
    textAlign: 'center',
  },
  letterHint: {
    fontSize: 23,
    color: DARK,
    fontWeight: '800',
    marginTop: 12,
  },
  emoji: {
    fontSize: 56,
    marginTop: 14,
  },
  celebration: {
    fontSize: 60,
    marginVertical: 24,
  },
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
  savedMessage: {
    color: '#27834A',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 15,
    textAlign: 'center',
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
  navigation: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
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
});

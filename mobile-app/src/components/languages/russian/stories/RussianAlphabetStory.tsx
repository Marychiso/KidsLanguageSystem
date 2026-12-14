import { useStoryCompletion, StoryCompletionFeedback } from '@/components/story-completion';
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';

import { LearningColors as C } from '@/constants/learning-theme';

const pages = [
  {
    title: 'Сад букв',
    text:
      'Элли гуляет по красивому саду. ' +
      'Вокруг неё появляются буквы: А, Б, В, Г и Д. ' +
      'У каждой буквы есть своё имя!',
  },
  {
    title: 'Новые знакомые',
    text:
      'Элли идёт дальше и встречает новые буквы. ' +
      'Вот Е и Ё. Они похожи, но у буквы Ё есть две точки сверху. ' +
      'А рядом прыгают Ж, З и И!',
  },
  {
    title: 'Все буквы вместе',
    text:
      'Наконец, все тридцать три буквы русского алфавита ' +
      'собираются вместе: от А до Я. ' +
      'Элли улыбается и говорит: «Как много букв! ' +
      'Из них можно составлять слова!»',
  },
];

const ending =
  'Элли машет буквам на прощание и с улыбкой возвращается домой.';

const firstWords = [
  { letter: 'А', word: 'Арбуз', picture: '🍉' },
  { letter: 'Б', word: 'Банан', picture: '🍌' },
  { letter: 'В', word: 'Велосипед', picture: '🚲' },
  { letter: 'Г', word: 'Гриб', picture: '🍄' },
  { letter: 'Д', word: 'Дом', picture: '🏠' },
];

const nextWords = [
  { letter: 'Е', word: 'Енот', picture: '🦝' },
  { letter: 'Ё', word: 'Ёж', picture: '🦔' },
  { letter: 'Ж', word: 'Жираф', picture: '🦒' },
  { letter: 'З', word: 'Зебра', picture: '🦓' },
  { letter: 'И', word: 'Индюк', picture: '🦃' },
];

const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const letterNames: Record<string, string> = {
  А: 'а',
  Б: 'бэ',
  В: 'вэ',
  Г: 'гэ',
  Д: 'дэ',
  Е: 'е',
  Ё: 'ё',
  Ж: 'жэ',
  З: 'зэ',
  И: 'и',
  Й: 'и краткое',
  К: 'ка',
  Л: 'эль',
  М: 'эм',
  Н: 'эн',
  О: 'о',
  П: 'пэ',
  Р: 'эр',
  С: 'эс',
  Т: 'тэ',
  У: 'у',
  Ф: 'эф',
  Х: 'ха',
  Ц: 'цэ',
  Ч: 'че',
  Ш: 'ша',
  Щ: 'ща',
  Ъ: 'твёрдый знак',
  Ы: 'ы',
  Ь: 'мягкий знак',
  Э: 'э',
  Ю: 'ю',
  Я: 'я',
};

const pastelColors = [
  C.blue,
  C.yellow,
  C.pink,
  C.green,
  C.lavender,
];

function isForeground() {
  return (
    AppState.currentState == null ||
    AppState.currentState === 'active'
  );
}

function JumpingLetter({
  letter,
  index,
  animate,
  onPress,
}: {
  letter: string;
  index: number;
  animate: boolean;
  onPress: () => void;
}) {
  const jump = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    jump.setValue(0);

    if (!animate) return;

    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 160),
        Animated.timing(jump, {
          toValue: -16,
          duration: 400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
          isInteraction: false,
        }),
        Animated.timing(jump, {
          toValue: 0,
          duration: 500,
          easing: Easing.bounce,
          useNativeDriver: Platform.OS !== 'web',
          isInteraction: false,
        }),
        Animated.delay(1100),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
      jump.setValue(0);
    };
  }, [animate, index, jump]);

  return (
    <Animated.View
      style={{
        transform: [{ translateY: jump }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Послушать название буквы: ${letterNames[letter]}`}
        onPress={onPress}
        style={[
          styles.floatingLetter,
          {
            backgroundColor:
              pastelColors[index % pastelColors.length],
          },
        ]}
      >
        <Text style={styles.floatingLetterText}>
          {letter}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export default function RussianAlphabetStory() {
  const storyCompletion = useStoryCompletion('russian', 'alphabet');
  const [page, setPage] = useState(0);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(isForeground);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [message, setMessage] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [selectedLetter, setSelectedLetter] =
    useState<string | null>(null);

  const mounted = useRef(true);
  const active = useRef(false);
  const requestId = useRef(0);
  const readFollowingPages = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const voiceRef = useRef<Speech.Voice | undefined>(undefined);

  const loadVoice = useCallback(async () => {
    const voices = await Speech.getAvailableVoicesAsync();

    const russianVoices = voices.filter((voice) =>
      /^ru(?:[-_]|$)/i.test(voice.language),
    );

    const russianRussiaVoices = russianVoices.filter((voice) =>
      /^ru[-_]RU$/i.test(voice.language),
    );

    const selected =
      russianRussiaVoices.find(
        (voice) => voice.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      russianRussiaVoices[0] ??
      russianVoices.find(
        (voice) => voice.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      russianVoices[0];

    if (mounted.current) {
      voiceRef.current = selected;
    }

    return selected;
  }, []);

  const stopNarration = useCallback(() => {
    requestId.current += 1;
    return Speech.stop().catch(() => {});
  }, []);

  const stopReading = useCallback(() => {
    readFollowingPages.current = false;
    void stopNarration();

    if (mounted.current) {
      setSpeaking(false);
    }
  }, [stopNarration]);

  useEffect(() => {
    mounted.current = true;

    void loadVoice().catch(() => {});

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted.current) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted.current) {
          setReduceMotion(enabled);
        }
      },
    );

    return () => {
      mounted.current = false;
      active.current = false;
      readFollowingPages.current = false;
      subscription.remove();
      void stopNarration();
    };
  }, [loadVoice, stopNarration]);

  useFocusEffect(
    useCallback(() => {
      active.current = isForeground();
      setFocused(true);
      setForeground(active.current);
      setSpeaking(false);

      const subscription = AppState.addEventListener(
        'change',
        (state) => {
          active.current = state === 'active';

          if (mounted.current) {
            setForeground(active.current);
          }

          if (!active.current) {
            stopReading();
          }
        },
      );

      return () => {
        active.current = false;
        readFollowingPages.current = false;
        subscription.remove();
        void stopNarration();

        if (mounted.current) {
          setFocused(false);
          setSpeaking(false);
        }
      };
    }, [stopNarration, stopReading]),
  );

  function isCurrent(request: number) {
    return (
      mounted.current &&
      active.current &&
      request === requestId.current
    );
  }

  async function speak(text: string) {
    if (!mounted.current || !active.current) return;

    const stopping = stopNarration();
    const thisRequest = requestId.current;

    setMessage('');
    setSpeaking(true);

    try {
      await stopping;
      if (!isCurrent(thisRequest)) return;

      const selected = voiceRef.current ?? (await loadVoice());

      if (!isCurrent(thisRequest)) return;

      if (!selected) {
        readFollowingPages.current = false;
        setSpeaking(false);
        setMessage(
          'На этом устройстве нет доступного русского голоса. ' +
            'Ты можешь продолжать читать историю и выбирать буквы.',
        );
        return;
      }

      Speech.speak(text, {
        language: selected.language,
        voice: selected.identifier,
        rate: 0.83,
        pitch: 1,
        volume: 1,

        onDone: () => {
          if (isCurrent(thisRequest)) {
            setSpeaking(false);
          }
        },

        onStopped: () => {
          if (isCurrent(thisRequest)) {
            setSpeaking(false);
          }
        },

        onError: () => {
          if (isCurrent(thisRequest)) {
            readFollowingPages.current = false;
            setSpeaking(false);
            setMessage(
              'Не удалось прочитать текст. Попробуй ещё раз.',
            );
          }
        },
      });
    } catch {
      if (isCurrent(thisRequest)) {
        readFollowingPages.current = false;
        setSpeaking(false);
        setMessage(
          'Не удалось прочитать текст. Попробуй ещё раз.',
        );
      }
    }
  }

  function narrationFor(index: number) {
    return index === pages.length - 1
      ? `${pages[index].text} ${ending}`
      : pages[index].text;
  }

  function toggleReading() {
    if (speaking) {
      stopReading();
      return;
    }

    readFollowingPages.current = true;
    void speak(narrationFor(page));
  }

  function hearLetter(letter: string, word?: string) {
    readFollowingPages.current = false;
    setSelectedLetter(letter);

    const name = letterNames[letter];

    if (letter === 'Ъ' || letter === 'Ь') {
      void speak(`Это ${name}. У этой буквы нет своего звука.`);
      return;
    }

    void speak(
      word
        ? `Буква ${name}. ${word}.`
        : `Буква ${name}.`,
    );
  }

  function changePage(nextPage: number) {
    if (nextPage < 0 || nextPage >= pages.length) return;

    setPage(nextPage);
    setSelectedLetter(null);
    setMessage('');
    scrollRef.current?.scrollTo({ y: 0, animated: false });

    if (readFollowingPages.current) {
      void speak(narrationFor(nextPage));
    } else {
      stopReading();
    }
  }

  function leaveStory() {
    stopReading();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/mary/learning');
    }
  }

  function goBack() {
    if (page > 0) {
      changePage(page - 1);
      return;
    }

    leaveStory();
  }

  function replay() {
    readFollowingPages.current = true;
    changePage(0);
  }

  const words = page === 0 ? firstWords : nextWords;

  const sceneLetters =
    page === 0
      ? ['А', 'Б', 'В']
      : page === 1
        ? ['Е', 'Ё', 'Ж']
        : ['Э', 'Ю', 'Я'];

  const animate = focused && foreground && !reduceMotion;
  const lastPage = page === pages.length - 1;

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <StoryCompletionFeedback completion={storyCompletion} />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              onPress={goBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>← Назад</Text>
            </Pressable>

            <Text style={styles.pageNumber}>
              {page + 1} / {pages.length}
            </Text>
          </View>

          <Text style={styles.title}>
            Элли в саду букв
          </Text>

          <View style={styles.scene}>
            <Text accessible={false} style={styles.sun}>
              ☀️
            </Text>

            <Text accessible={false} style={styles.cloud}>
              ☁️
            </Text>

            <View style={styles.hill} />
            <View style={styles.path} />

            <Text accessible={false} style={styles.tree}>
              🌳
            </Text>

            <Text
              accessibilityLabel="Элли гуляет по саду"
              style={styles.ally}
            >
              {lastPage ? '🙋🏽‍♀️' : '🚶🏽‍♀️'}
            </Text>

            <View style={styles.sceneLetters}>
              {sceneLetters.map((letter, index) => (
                <JumpingLetter
                  key={`${page}-${letter}`}
                  letter={letter}
                  index={index}
                  animate={animate}
                  onPress={() => hearLetter(letter)}
                />
              ))}
            </View>

            <Text accessible={false} style={styles.flowers}>
              🌷  🌼  🌷
            </Text>

            {lastPage && (
              <Text accessible={false} style={styles.sparkles}>
                ✨
              </Text>
            )}
          </View>

          <View style={styles.storyCard}>
            <Text style={styles.sceneTitle}>
              {pages[page].title}
            </Text>

            <Text style={styles.storyText}>
              {pages[page].text}
            </Text>

            {lastPage && (
              <Text style={styles.ending}>{ending} ✨</Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                speaking
                  ? 'Остановить чтение'
                  : 'Послушать эту страницу на русском языке'
              }
              onPress={toggleReading}
              style={({ pressed }) => [
                styles.readButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                {speaking ? '■ Остановить' : '▶ Слушать'}
              </Text>
            </Pressable>

            {!!message && (
              <Text
                accessibilityLiveRegion="polite"
                style={styles.message}
              >
                {message}
              </Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>
            {lastPage ? 'Нажми на букву' : 'Нажми на картинку'}
          </Text>

          {!lastPage ? (
            <View style={styles.wordGrid}>
              {words.map((item, index) => (
                <Pressable
                  key={item.letter}
                  accessibilityRole="button"
                  accessibilityLabel={
                    `Буква ${letterNames[item.letter]}. ${item.word}.`
                  }
                  accessibilityState={{
                    selected: selectedLetter === item.letter,
                  }}
                  onPress={() =>
                    hearLetter(item.letter, item.word)
                  }
                  style={({ pressed }) => [
                    styles.wordCard,
                    {
                      backgroundColor:
                        pastelColors[index % pastelColors.length],
                    },
                    selectedLetter === item.letter &&
                      styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.cardLetter}>
                    {item.letter}
                  </Text>

                  <Text
                    accessible={false}
                    style={styles.picture}
                  >
                    {item.picture}
                  </Text>

                  <Text style={styles.word}>{item.word}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <>
              <View style={styles.alphabetGrid}>
                {alphabet.map((letter, index) => (
                  <Pressable
                    key={letter}
                    accessibilityRole="button"
                    accessibilityLabel={
                      `Послушать название буквы: ${letterNames[letter]}`
                    }
                    accessibilityState={{
                      selected: selectedLetter === letter,
                    }}
                    onPress={() => hearLetter(letter)}
                    style={({ pressed }) => [
                      styles.alphabetTile,
                      {
                        backgroundColor:
                          pastelColors[index % pastelColors.length],
                      },
                      selectedLetter === letter && styles.selected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.alphabetLetter}>
                      {letter}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {selectedLetter && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.selectedName}
                >
                  {selectedLetter} — {letterNames[selectedLetter]}
                </Text>
              )}

              <Text style={styles.alphabetHint}>
                Ъ — твёрдый знак. Ь — мягкий знак.
                {'\n'}
                У этих букв нет собственных звуков.
              </Text>
            </>
          )}

          <View style={styles.controls}>
            {lastPage && (
              <Pressable
                accessibilityRole="button"
                onPress={replay}
                style={({ pressed }) => [
                  styles.replayButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.linkText}>
                  ↻ Сначала
                </Text>
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (lastPage) {
                  void storyCompletion.finish(() => { readFollowingPages.current = false; return stopReading(); });
                } else {
                  changePage(page + 1);
                }
              }}
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.nextText}>
                {lastPage ? 'Завершить ✓' : 'Дальше →'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 30,
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    backgroundColor: C.blue,
    borderRadius: 16,
  },
  linkText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  pageNumber: {
    color: C.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: C.text,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 18,
  },
  scene: {
    height: 220,
    backgroundColor: C.blue,
    borderRadius: 26,
    overflow: 'hidden',
    marginBottom: 16,
  },
  sun: {
    position: 'absolute',
    right: 14,
    top: 8,
    fontSize: 42,
  },
  cloud: {
    position: 'absolute',
    left: '36%',
    top: 8,
    fontSize: 42,
  },
  hill: {
    position: 'absolute',
    left: -30,
    right: -30,
    bottom: -30,
    height: 110,
    backgroundColor: '#BFE5B0',
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
  },
  path: {
    position: 'absolute',
    bottom: -35,
    left: '22%',
    width: 100,
    height: 105,
    backgroundColor: '#F8DDB5',
    borderRadius: 45,
    transform: [{ rotate: '35deg' }],
  },
  tree: {
    position: 'absolute',
    left: 0,
    top: 38,
    fontSize: 84,
  },
  ally: {
    position: 'absolute',
    bottom: 20,
    left: 22,
    fontSize: 65,
  },
  sceneLetters: {
    position: 'absolute',
    left: 98,
    right: 10,
    bottom: 62,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  floatingLetter: {
    width: 48,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.white,
  },
  floatingLetterText: {
    color: C.primary,
    fontSize: 32,
    fontWeight: '900',
  },
  flowers: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    fontSize: 25,
  },
  sparkles: {
    position: 'absolute',
    left: '53%',
    top: 55,
    fontSize: 30,
  },
  storyCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 18,
  },
  sceneTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.primary,
    marginBottom: 10,
  },
  storyText: {
    color: C.text,
    fontSize: 17,
    lineHeight: 27,
  },
  ending: {
    color: C.textSecondary,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 12,
  },
  readButton: {
    minHeight: 46,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: C.lavender,
    borderRadius: 15,
    marginTop: 16,
  },
  message: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 22,
    marginBottom: 12,
  },
  wordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  wordCard: {
    width: '48%',
    minHeight: 140,
    padding: 12,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardLetter: {
    position: 'absolute',
    top: 8,
    left: 12,
    fontSize: 25,
    fontWeight: '900',
    color: C.primary,
  },
  picture: {
    fontSize: 46,
    marginTop: 12,
    marginBottom: 8,
  },
  word: {
    color: C.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  alphabetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  alphabetTile: {
    width: 48,
    minHeight: 52,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  alphabetLetter: {
    color: C.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  selected: {
    borderColor: C.primary,
  },
  selectedName: {
    color: C.primary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 16,
  },
  alphabetHint: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  replayButton: {
    flex: 1,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.lavender,
    borderRadius: 18,
    padding: 12,
  },
  nextButton: {
    flex: 1,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.primary,
    borderRadius: 18,
    padding: 12,
  },
  nextText: {
    color: C.white,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
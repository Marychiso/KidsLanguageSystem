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
    title: '走进拼音花园',
    text:
      '艾莉走进一个美丽的花园。她看见了猫、狗和小鸟。' +
      '每张图片下面都有拼音。拼音可以帮助我们学习汉字的读音。',
  },
  {
    title: '发现新朋友',
    text:
      '艾莉继续往前走。她看见水里的鱼、草地上的兔子，' +
      '还有一碗米。她点点图片，听一听，再跟着读。',
  },
  {
    title: '一起读一读',
    text:
      '艾莉又看到了今天认识的六个字：猫、狗、鸟、鱼、兔、米。' +
      '她看着拼音，听着声音，开心地读了起来。',
  },
];

const ending = '艾莉挥挥手，笑着说：“下次再来学拼音！”';

type WordItem = {
  id: string;
  pinyin: string;
  word: string;
  picture: string;
};

const words: WordItem[] = [
  { id: 'cat', pinyin: 'māo', word: '猫', picture: '🐱' },
  { id: 'dog', pinyin: 'gǒu', word: '狗', picture: '🐶' },
  { id: 'bird', pinyin: 'niǎo', word: '鸟', picture: '🐦' },
  { id: 'fish', pinyin: 'yú', word: '鱼', picture: '🐟' },
  { id: 'rabbit', pinyin: 'tù', word: '兔', picture: '🐰' },
  { id: 'rice', pinyin: 'mǐ', word: '米', picture: '🍚' },
];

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

function JumpingSyllable({
  item,
  index,
  animate,
  onPress,
}: {
  item: WordItem;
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
    <Animated.View style={{ transform: [{ translateY: jump }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`听${item.word}的读音`}
        onPress={onPress}
        style={[
          styles.floatingTile,
          {
            backgroundColor:
              pastelColors[index % pastelColors.length],
          },
        ]}
      >
        <Text style={styles.floatingPinyin}>{item.pinyin}</Text>
        <Text style={styles.floatingWord}>{item.word}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function MandarinPinyinStory() {
  const storyCompletion = useStoryCompletion('chinese', 'alphabet');
  const [page, setPage] = useState(0);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(isForeground);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [message, setMessage] = useState('');
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  const mounted = useRef(true);
  const active = useRef(false);
  const requestId = useRef(0);
  const readFollowingPages = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const voiceRef = useRef<Speech.Voice | undefined>(undefined);

  const loadVoice = useCallback(async () => {
    const voices = await Speech.getAvailableVoicesAsync();

    const mandarinVoices = voices.filter((voice) => {
      const language = voice.language.replace(/_/g, '-');

      if (/cantonese|粤语|粵語/i.test(voice.name)) return false;
      if (/^cmn(?:-|$)/i.test(language)) return true;
      if (!/^zh(?:-|$)/i.test(language)) return false;
      if (/(?:^|-)(HK|MO)(?:-|$)/i.test(language)) return false;

      return (
        /^zh$/i.test(language) ||
        /^zh-(?:CN|SG|TW|Hans|Hant)(?:-|$)/i.test(language)
      );
    });

    const preferredVoices = mandarinVoices.filter((voice) => {
      const language = voice.language.replace(/_/g, '-');

      return (
        /(?:^|-)CN(?:-|$)/i.test(language) ||
        /(?:^|-)Hans(?:-|$)/i.test(language)
      );
    });

    const selected =
      preferredVoices.find(
        (voice) => voice.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      preferredVoices[0] ??
      mandarinVoices.find(
        (voice) => voice.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      mandarinVoices[0];

    if (mounted.current) voiceRef.current = selected;
    return selected;
  }, []);

  const stopNarration = useCallback(() => {
    requestId.current += 1;
    return Speech.stop().catch(() => {});
  }, []);

  useEffect(() => {
    mounted.current = true;

    void loadVoice().catch(() => {});

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted.current) setReduceMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted.current) setReduceMotion(enabled);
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

      const subscription = AppState.addEventListener('change', (state) => {
        active.current = state === 'active';

        if (mounted.current) {
          setForeground(active.current);
        }

        if (!active.current) {
          readFollowingPages.current = false;
          void stopNarration();
        }
      });

      return () => {
        active.current = false;
        readFollowingPages.current = false;
        subscription.remove();
        void stopNarration();

        if (mounted.current) setFocused(false);
      };
    }, [stopNarration]),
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

    try {
      await stopping;
      if (!isCurrent(thisRequest)) return;

      const selected = voiceRef.current ?? (await loadVoice());
      if (!isCurrent(thisRequest)) return;

      if (!selected) {
        readFollowingPages.current = false;
        setMessage(
          '此设备没有可用的普通话语音。你仍然可以阅读故事。',
        );
        return;
      }

      Speech.speak(text, {
        language: selected.language,
        voice: selected.identifier,
        rate: 0.83,
        pitch: 1,
        volume: 1,
        onError: () => {
          if (isCurrent(thisRequest)) {
            readFollowingPages.current = false;
            setMessage('暂时无法播放语音，请再试一次。');
          }
        },
      });
    } catch {
      if (isCurrent(thisRequest)) {
        readFollowingPages.current = false;
        setMessage('暂时无法播放语音，请再试一次。');
      }
    }
  }

  function narrationFor(index: number) {
    return index === pages.length - 1
      ? `${pages[index].text}${ending}`
      : pages[index].text;
  }

  function hearWord(item: WordItem) {
    readFollowingPages.current = false;
    setSelectedWord(item.id);

    // Speak the Chinese character, not the Latin pinyin spelling.
    void speak(item.word);
  }

  function changePage(nextPage: number) {
    if (nextPage < 0 || nextPage >= pages.length) return;

    setPage(nextPage);
    setSelectedWord(null);
    setMessage('');
    scrollRef.current?.scrollTo({ y: 0, animated: false });

    if (readFollowingPages.current) {
      void speak(narrationFor(nextPage));
    } else {
      void stopNarration();
    }
  }

  function openStories() {
    readFollowingPages.current = false;
    void stopNarration();

    router.replace({
      pathname: '/mary/categories',
      params: {
        language: 'chinese',
        activity: 'stories',
      },
    });
  }

  function goBack() {
    if (page > 0) {
      changePage(page - 1);
      return;
    }

    readFollowingPages.current = false;
    void stopNarration();

    if (router.canGoBack()) {
      router.back();
    } else {
      openStories();
    }
  }

  function replay() {
    readFollowingPages.current = true;
    changePage(0);
  }

  const lastPage = page === pages.length - 1;
  const pageWords = page === 0 ? words.slice(0, 3) : words.slice(3);
  const sceneWords =
    page === 0
      ? words.slice(0, 3)
      : page === 1
        ? words.slice(3)
        : [words[0], words[3], words[5]];
  const animate = focused && foreground && !reduceMotion;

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
              accessibilityLabel={page > 0 ? '返回上一页' : '返回'}
              onPress={goBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>← 返回</Text>
            </Pressable>

            <Text style={styles.pageNumber}>
              {page + 1} / {pages.length}
            </Text>
          </View>

          <Text style={styles.title}>艾莉的拼音花园</Text>

          <View style={styles.scene}>
            <Text accessible={false} style={styles.sun}>☀️</Text>
            <Text accessible={false} style={styles.cloud}>☁️</Text>

            <View style={styles.hill} />
            <View style={styles.path} />

            <Text accessible={false} style={styles.tree}>🌳</Text>

            <Text
              accessibilityLabel="艾莉在花园里"
              style={styles.ally}
            >
              {lastPage ? '🙋🏽‍♀️' : '🚶🏽‍♀️'}
            </Text>

            <View style={styles.sceneLetters}>
              {sceneWords.map((item, index) => (
                <JumpingSyllable
                  key={`${page}-${item.id}`}
                  item={item}
                  index={index}
                  animate={animate}
                  onPress={() => hearWord(item)}
                />
              ))}
            </View>

            <Text accessible={false} style={styles.flowers}>
              🌷  🌼  🌷
            </Text>

            {lastPage && (
              <Text accessible={false} style={styles.sparkles}>✨</Text>
            )}
          </View>

          <View style={styles.storyCard}>
            <Text style={styles.sceneTitle}>{pages[page].title}</Text>
            <Text style={styles.storyText}>{pages[page].text}</Text>

            {lastPage && (
              <Text style={styles.ending}>{ending} ✨</Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="用普通话朗读这一页"
              onPress={() => {
                readFollowingPages.current = true;
                void speak(narrationFor(page));
              }}
              style={({ pressed }) => [
                styles.readButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>🔊 听故事</Text>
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
            {lastPage ? '复习今天的拼音' : '点图片，听一听'}
          </Text>

          <Text style={styles.hint}>
            看拼音，听读音，再跟着读。
          </Text>

          {!lastPage ? (
            <View style={styles.wordGrid}>
              {pageWords.map((item, index) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`听${item.word}的读音`}
                  accessibilityState={{
                    selected: selectedWord === item.id,
                  }}
                  onPress={() => hearWord(item)}
                  style={({ pressed }) => [
                    styles.wordCard,
                    {
                      backgroundColor:
                        pastelColors[index % pastelColors.length],
                    },
                    selectedWord === item.id && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.cardPinyin}>{item.pinyin}</Text>
                  <Text accessible={false} style={styles.picture}>
                    {item.picture}
                  </Text>
                  <Text style={styles.word}>{item.word}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.reviewGrid}>
              {words.map((item, index) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`听${item.word}的读音`}
                  accessibilityState={{
                    selected: selectedWord === item.id,
                  }}
                  onPress={() => hearWord(item)}
                  style={({ pressed }) => [
                    styles.reviewTile,
                    {
                      backgroundColor:
                        pastelColors[index % pastelColors.length],
                    },
                    selectedWord === item.id && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.reviewPinyin}>{item.pinyin}</Text>
                  <Text accessible={false} style={styles.reviewPicture}>
                    {item.picture}
                  </Text>
                  <Text style={styles.word}>{item.word}</Text>
                </Pressable>
              ))}
            </View>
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
                <Text style={styles.linkText}>↻ 再听一遍</Text>
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (lastPage) {
                  void storyCompletion.finish(() => { readFollowingPages.current = false; return stopNarration(); });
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
                {lastPage ? '完成 ✓' : '下一页 →'}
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
    left: 90,
    right: 6,
    bottom: 62,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  floatingTile: {
    width: 60,
    minHeight: 64,
    paddingVertical: 5,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.white,
  },
  floatingPinyin: {
    color: C.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  floatingWord: {
    color: C.text,
    fontSize: 17,
    marginTop: 2,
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
    marginBottom: 6,
  },
  hint: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 20,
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
    minHeight: 150,
    padding: 12,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardPinyin: {
    fontSize: 25,
    fontWeight: '800',
    color: C.primary,
  },
  picture: {
    fontSize: 46,
    marginTop: 6,
    marginBottom: 8,
  },
  word: {
    color: C.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  reviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  reviewTile: {
    width: '30%',
    minHeight: 126,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  reviewPinyin: {
    color: C.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  reviewPicture: {
    fontSize: 30,
    marginVertical: 5,
  },
  selected: {
    borderColor: C.primary,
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
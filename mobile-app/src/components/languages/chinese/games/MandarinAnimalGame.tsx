import { useGameCompletion } from '@/components/game-completion';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { LearningColors as C } from '@/constants/learning-theme';

type AnimalId = 'dog' | 'cat' | 'cow' | 'bird';
type Phase = 'ready' | 'playing' | 'paused' | 'found' | 'won';

const ANIMALS = {
  dog: {
    name: '小狗',
    pinyin: 'xiǎo gǒu',
    emoji: '🐶',
    cry: '汪汪！',
    image: require('../../../../../assets/animals/dog.jpg'),
  },
  cat: {
    name: '小猫',
    pinyin: 'xiǎo māo',
    emoji: '🐱',
    cry: '喵喵！',
    image: require('../../../../../assets/animals/cat.jpg'),
  },
  cow: {
    name: '奶牛',
    pinyin: 'nǎi niú',
    emoji: '🐮',
    cry: '哞哞！',
    image: require('../../../../../assets/animals/cow.jpg'),
  },
  bird: {
    name: '小鸟',
    pinyin: 'xiǎo niǎo',
    emoji: '🐦',
    cry: '叽叽喳喳！',
    image: require('../../../../../assets/animals/bird.jpg'),
  },
};

const IDS: AnimalId[] = ['dog', 'cat', 'cow', 'bird'];
const TOTAL_ROUNDS = 6;
const NATIVE_DRIVER = Platform.OS !== 'web';

function isForeground() {
  return (
    AppState.currentState == null ||
    AppState.currentState === 'active'
  );
}

function shuffled<T,>(values: readonly T[]): T[] {
  const result = [...values];

  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }

  return result;
}

function makeTargets(): AnimalId[] {
  return [...shuffled(IDS), ...shuffled(IDS).slice(0, 2)];
}

function clueFor(animal: AnimalId) {
  return `找一找${ANIMALS[animal].name}！`;
}

function GameButton({
  title,
  onPress,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.secondaryText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function HidingSpot({
  animalId,
  index,
  active,
  revealed,
  reducedMotion,
  onPress,
}: {
  animalId: AnimalId;
  index: number;
  active: boolean;
  revealed: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const peek = useRef(new Animated.Value(0)).current;
  const animal = ANIMALS[animalId];

  useEffect(() => {
    peek.stopAnimation();

    if (revealed) {
      if (reducedMotion) {
        peek.setValue(1);
        return;
      }

      const reveal = Animated.spring(peek, {
        toValue: 1,
        friction: 5,
        tension: 65,
        useNativeDriver: NATIVE_DRIVER,
        isInteraction: false,
      });

      reveal.start();
      return () => reveal.stop();
    }

    if (!active || reducedMotion) {
      peek.setValue(0.55);
      return;
    }

    peek.setValue(0);

    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(250 + index * 240),
        Animated.timing(peek, {
          toValue: 0.8,
          duration: 650,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
        Animated.delay(900),
        Animated.timing(peek, {
          toValue: 0,
          duration: 650,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
        Animated.delay(350),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [active, index, peek, reducedMotion, revealed]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`这丛灌木后面是${animal.name}`}
      accessibilityState={{ disabled: !active }}
      disabled={!active}
      onPress={onPress}
      style={({ pressed }) => [
        styles.hidingSpot,
        revealed && styles.foundSpot,
        pressed && active && styles.pressed,
      ]}
    >
      <View pointerEvents="none" style={styles.spotScene}>
        <Text style={styles.flower}>
          {index % 2 === 0 ? '🌼' : '🌷'}
        </Text>

        <Animated.View
          style={[
            styles.animal,
            {
              transform: [
                {
                  translateY: peek.interpolate({
                    inputRange: [0, 1],
                    outputRange: [38, -4],
                  }),
                },
                {
                  rotate: peek.interpolate({
                    inputRange: [0, 1],
                    outputRange: [
                      index % 2 === 0 ? '-7deg' : '7deg',
                      '0deg',
                    ],
                  }),
                },
              ],
            },
          ]}
        >
          <Image
            source={animal.image}
            style={styles.photo}
            resizeMode="cover"
          />
        </Animated.View>

        <View style={styles.bush}>
          <View style={[styles.leaf, styles.leafLeft]} />
          <View style={[styles.leaf, styles.leafMiddle]} />
          <View style={[styles.leaf, styles.leafRight]} />

          <View style={styles.bushBase}>
            <Text style={styles.decoration}>
              {revealed ? '⭐' : '✿'}
            </Text>
          </View>
        </View>

        {revealed && (
          <View style={styles.nameBadge}>
            <Text style={styles.nameText}>{animal.name}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function MandarinAnimalGame() {
  const gameCompletion = useGameCompletion('ZH', 'Animals');
  const dog = useAudioPlayer(
    require('../../../../../assets/sounds/dog.mp3'),
  );
  const cat = useAudioPlayer(
    require('../../../../../assets/sounds/cat.mp3'),
  );
  const cow = useAudioPlayer(
    require('../../../../../assets/sounds/cow.mp3'),
  );
  const bird = useAudioPlayer(
    require('../../../../../assets/sounds/bird.mp3'),
  );

  const players = useMemo(
    () => ({ dog, cat, cow, bird }),
    [dog, cat, cow, bird],
  );

  const [phase, setPhase] = useState<Phase>('ready');
  const [targets, setTargets] = useState<AnimalId[]>(IDS);
  const [positions, setPositions] = useState<AnimalId[]>(IDS);
  const [round, setRound] = useState(0);
  const [stars, setStars] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [audioMessage, setAudioMessage] = useState('');
  const [screenActive, setScreenActive] = useState(false);

  const mounted = useRef(true);
  const phaseRef = useRef<Phase>('ready');
  const focused = useRef(false);
  const foreground = useRef(isForeground());
  const soundRef = useRef(true);
  const audioRequest = useRef(0);
  const voice = useRef<Speech.Voice | undefined>(undefined);

  const target = targets[round] ?? 'dog';
  const targetAnimal = ANIMALS[target];

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    if (mounted.current) setPhase(next);
  }, []);

  const stopAudio = useCallback(() => {
    audioRequest.current += 1;
    const stopping = Speech.stop().catch(() => {});

    Object.values(players).forEach((player) => {
      try {
        player.pause();
      } catch {
        // A player may already be released during navigation.
      }
    });

    return stopping;
  }, [players]);

  const loadVoice = useCallback(async () => {
    const voices = await Speech.getAvailableVoicesAsync();

    const mandarin = voices.filter((item) => {
      const language = item.language.replace(/_/g, '-');

      if (/cantonese|粤语|粵語/i.test(item.name)) return false;
      if (/^cmn(?:-|$)/i.test(language)) return true;
      if (!/^zh(?:-|$)/i.test(language)) return false;
      if (/(?:^|-)(HK|MO)(?:-|$)/i.test(language)) return false;

      return (
        /^zh$/i.test(language) ||
        /^zh-(?:CN|SG|TW|Hans|Hant)(?:-|$)/i.test(language)
      );
    });

    const preferred = mandarin.filter((item) => {
      const language = item.language.replace(/_/g, '-');

      return (
        /(?:^|-)CN(?:-|$)/i.test(language) ||
        /(?:^|-)Hans(?:-|$)/i.test(language)
      );
    });

    const selected =
      preferred.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      preferred[0] ??
      mandarin.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced,
      ) ??
      mandarin[0];

    if (mounted.current) voice.current = selected;
    return selected;
  }, []);

  function canPlay(request: number) {
    return (
      mounted.current &&
      focused.current &&
      foreground.current &&
      soundRef.current &&
      request === audioRequest.current
    );
  }

  async function playAnimalSound(
    animal: AnimalId,
    request: number,
  ) {
    if (!canPlay(request)) return;

    try {
      await players[animal].seekTo(0);

      if (canPlay(request)) {
        players[animal].play();
      }
    } catch {
      if (canPlay(request)) {
        setAudioMessage('请点击“听叫声”再试一次。');
      }
    }
  }

  async function speak(text: string, animalAfter?: AnimalId) {
    const stopping = stopAudio();
    const request = audioRequest.current;

    if (!canPlay(request)) return;

    setAudioMessage('');
    let cryStarted = false;

    function playCryAfterClue() {
      if (!cryStarted && animalAfter && canPlay(request)) {
        cryStarted = true;
        void playAnimalSound(animalAfter, request);
      }
    }

    function handleError() {
      if (!canPlay(request)) return;

      setAudioMessage('暂时无法播放语音。你可以看图片继续寻找动物。');
      playCryAfterClue();
    }

    try {
      await stopping;
      if (!canPlay(request)) return;

      const selected = voice.current ?? (await loadVoice());
      if (!canPlay(request)) return;

      if (!selected) {
        setAudioMessage(
          '此设备没有可用的普通话语音。你仍然可以看图片、听动物叫声，继续游戏。',
        );
        playCryAfterClue();
        return;
      }

      Speech.speak(text, {
        language: selected.language,
        voice: selected.identifier,
        rate: 0.83,
        pitch: 1,
        volume: 1,
        onDone: playCryAfterClue,
        onError: handleError,
      });
    } catch {
      handleError();
    }
  }

  useEffect(() => {
    mounted.current = true;
    void loadVoice().catch(() => {});

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted.current) setReducedMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted.current) setReducedMotion(enabled);
      },
    );

    return () => {
      mounted.current = false;
      subscription.remove();
    };
  }, [loadVoice]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      foreground.current = isForeground();
      setScreenActive(foreground.current);

      function pauseIfPlaying() {
        void stopAudio();

        if (phaseRef.current === 'playing') {
          changePhase('paused');
        }
      }

      if (!foreground.current) pauseIfPlaying();

      const subscription = AppState.addEventListener('change', (state) => {
        foreground.current = state === 'active';

        if (mounted.current) {
          setScreenActive(foreground.current);
        }

        if (!foreground.current) pauseIfPlaying();
      });

      return () => {
        focused.current = false;
        subscription.remove();

        if (mounted.current) setScreenActive(false);
        pauseIfPlaying();
      };
    }, [changePhase, stopAudio]),
  );

  function startGame() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => startGame());
        return;
      }
    }
    gameCompletion.reset();

    if (!focused.current || !foreground.current) return;

    const nextTargets = makeTargets();

    setTargets(nextTargets);
    setPositions(shuffled(IDS));
    setRound(0);
    setStars(0);
    setFeedback('看看灌木丛，谁藏在里面？');
    setAudioMessage('');
    changePhase('playing');
    void speak(clueFor(nextTargets[0]));
  }

  function chooseAnimal(animal: AnimalId) {
    if (
      phaseRef.current !== 'playing' ||
      !focused.current ||
      !foreground.current
    ) {
      return;
    }

    if (animal !== target) {
      const hint =
        `你看到了${ANIMALS[animal].name}。` +
        `继续找${targetAnimal.name}吧！`;

      setFeedback(hint);
      void speak(hint);
      return;
    }

    // Lock the round before updating the score.
    changePhase('found');
    setStars((previous) => previous + 1);
    setAudioMessage('');

    const success = `你找到${targetAnimal.name}了！`;

    setFeedback(`${success}${targetAnimal.cry}`);
    void speak(success, target);
  }

  function nextRound() {
    if (
      phaseRef.current !== 'found' ||
      !focused.current ||
      !foreground.current
    ) {
      return;
    }

    if (round + 1 === TOTAL_ROUNDS) {
      changePhase('won');
      setAudioMessage('');
      void speak('太棒了！你获得了六颗星星！');
      return;
    }

    const next = round + 1;

    setRound(next);
    setPositions(shuffled(IDS));
    setFeedback('动物们换了新的藏身处！');
    setAudioMessage('');
    changePhase('playing');
    void speak(clueFor(targets[next]));
  }

  function pauseGame() {
    if (phaseRef.current !== 'playing') return;

    void stopAudio();
    changePhase('paused');
  }

  function resumeGame() {
    if (
      phaseRef.current !== 'paused' ||
      !focused.current ||
      !foreground.current
    ) {
      return;
    }

    changePhase('playing');
    void speak(clueFor(target));
  }

  function toggleSound() {
    soundRef.current = !soundRef.current;
    setSoundEnabled(soundRef.current);
    setAudioMessage('');

    if (soundRef.current && phaseRef.current === 'playing') {
      void speak(clueFor(target));
    } else {
      void stopAudio();
    }
  }

  async function hearSound() {
    if (phaseRef.current !== 'found') return;

    soundRef.current = true;
    setSoundEnabled(true);
    setAudioMessage('');

    const stopping = stopAudio();
    const request = audioRequest.current;

    await stopping;
    await playAnimalSound(target, request);
  }

  function openGames() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => openGames());
        return;
      }
    }

    void stopAudio();

    router.replace({
      pathname: '/mary/categories',
      params: {
        language: 'chinese',
        activity: 'games',
      },
    });
  }

  function goBack() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => goBack());
        return;
      }
    }

    if (router.canGoBack()) {
      void stopAudio();
      router.back();
    } else {
      openGames();
    }
  }

  const showGarden = phase === 'playing' || phase === 'found';

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <View style={styles.topBar}>
            <GameButton title="← 返回" onPress={goBack} secondary />

            <Text style={styles.score}>⭐ {stars}</Text>

            <GameButton
              title={soundEnabled ? '声音：开' : '声音：关'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>动物捉迷藏</Text>

          {phase === 'ready' && (
            <View style={styles.menuCard}>
              <Text style={styles.hero}>🌳 🐶 🌳</Text>
              <Text style={styles.heading}>谁藏起来了？</Text>

              <Text style={styles.description}>
                听听提示，看看灌木丛。找到动物后，点一点它！
              </Text>

              <View style={styles.animalLine}>
                {IDS.map((id) => (
                  <Text key={id} style={styles.smallAnimal}>
                    {ANIMALS[id].emoji}
                  </Text>
                ))}
              </View>

              <Text style={styles.smallText}>六轮游戏 · 不限时间</Text>

              <GameButton title="开始寻找 →" onPress={startGame} />
            </View>
          )}

          {showGarden && (
            <>
              <View style={styles.clueCard}>
                <Text style={styles.clueEmoji}>{targetAnimal.emoji}</Text>

                <View style={styles.clueWords}>
                  <Text style={styles.clueTitle}>
                    {phase === 'found'
                      ? `你找到${targetAnimal.name}了！`
                      : clueFor(target)}
                  </Text>

                  <Text style={styles.pinyin}>
                    {targetAnimal.name} · {targetAnimal.pinyin}
                  </Text>

                  <Text style={styles.smallText}>
                    第 {round + 1} 轮，共 {TOTAL_ROUNDS} 轮
                  </Text>
                </View>

                {phase === 'playing' && (
                  <GameButton
                    title="听提示"
                    onPress={() => {
                      void speak(clueFor(target));
                    }}
                    secondary
                  />
                )}
              </View>

              <View style={styles.progressRow}>
                {Array.from({ length: TOTAL_ROUNDS }, (_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.dot,
                      index < stars && styles.completedDot,
                    ]}
                  />
                ))}
              </View>

              <View style={styles.garden}>
                <View pointerEvents="none" style={styles.gardenHeader}>
                  <Text style={styles.cloud}>☁️</Text>
                  <Text style={styles.sun}>☀️</Text>
                  <Text style={styles.cloud}>☁️</Text>
                </View>

                <View style={styles.spots}>
                  {positions.map((animal, index) => (
                    <HidingSpot
                      key={`${round}-${animal}`}
                      animalId={animal}
                      index={index}
                      active={phase === 'playing' && screenActive}
                      revealed={phase === 'found' && animal === target}
                      reducedMotion={reducedMotion || !screenActive}
                      onPress={() => chooseAnimal(animal)}
                    />
                  ))}
                </View>

                <Text style={styles.gardenFooter}>🌿 🌼 🌿 🌷 🌿</Text>
              </View>

              <Text
                accessibilityLiveRegion="polite"
                style={styles.feedback}
              >
                {feedback}
              </Text>

              {phase === 'playing' ? (
                <GameButton title="暂停" onPress={pauseGame} secondary />
              ) : (
                <View style={styles.actionRow}>
                  <GameButton
                    title="听叫声 ♪"
                    onPress={() => {
                      void hearSound();
                    }}
                    secondary
                  />

                  <GameButton
                    title={
                      round + 1 === TOTAL_ROUNDS
                        ? '看看我的星星 →'
                        : '下一轮 →'
                    }
                    onPress={nextRound}
                  />
                </View>
              )}
            </>
          )}

          {phase === 'paused' && (
            <View style={styles.menuCard}>
              <Text style={styles.hero}>🌤️</Text>
              <Text style={styles.heading}>休息一下</Text>
              <Text style={styles.description}>动物朋友们在等你。</Text>

              <GameButton title="继续 →" onPress={resumeGame} />
              <GameButton
                title="重新开始"
                onPress={startGame}
                secondary
              />
            </View>
          )}

          {phase === 'won' && (
            <View style={styles.menuCard}>
              <Text style={styles.hero}>🏆</Text>
              <Text style={styles.heading}>太棒了！你全都找到了！</Text>

              <Text style={styles.description}>
                你完成了 {TOTAL_ROUNDS} 轮游戏，每轮获得一颗星星。
              </Text>

              <Text style={styles.winningStars}>
                {'⭐'.repeat(stars)}
              </Text>

              <GameButton title="再玩一次 ↻" onPress={startGame} />
              <GameButton
                title="返回游戏菜单"
                onPress={openGames}
                secondary
              />
            </View>
          )}

          {!!audioMessage && (
            <Text
              accessibilityLiveRegion="polite"
              style={styles.audioMessage}
            >
              {audioMessage}
            </Text>
          )}
        </View>
      </ScrollView>
    {gameCompletion.feedback}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 32,
  },
  panel: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: {
    color: C.text,
    fontSize: 27,
    fontWeight: '800',
    textAlign: 'center',
  },
  score: {
    color: C.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    backgroundColor: C.blue,
  },
  buttonText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  secondaryText: {
    color: C.primary,
  },
  pressed: {
    opacity: 0.78,
  },
  menuCard: {
    padding: 22,
    borderRadius: 26,
    gap: 16,
    backgroundColor: C.white,
  },
  hero: {
    fontSize: 46,
    textAlign: 'center',
  },
  heading: {
    fontSize: 23,
    color: C.primary,
    fontWeight: '800',
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: C.text,
    textAlign: 'center',
  },
  smallText: {
    fontSize: 13,
    color: C.textSecondary,
    textAlign: 'center',
  },
  pinyin: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
  },
  animalLine: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  smallAnimal: {
    fontSize: 28,
  },
  clueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
    padding: 14,
    borderRadius: 22,
    backgroundColor: C.white,
  },
  clueEmoji: {
    fontSize: 40,
  },
  clueWords: {
    flexGrow: 1,
    gap: 4,
  },
  clueTitle: {
    color: C.primary,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.blue,
  },
  completedDot: {
    backgroundColor: C.primary,
  },
  garden: {
    borderRadius: 26,
    padding: 12,
    backgroundColor: '#DCF2E3',
  },
  gardenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  cloud: {
    fontSize: 27,
  },
  sun: {
    fontSize: 33,
  },
  spots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  hidingSpot: {
    width: '48.5%',
    borderRadius: 20,
    backgroundColor: '#EFF8E9',
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  foundSpot: {
    borderColor: C.primary,
    backgroundColor: '#FFF6D8',
  },
  spotScene: {
    height: 145,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  flower: {
    position: 'absolute',
    left: 6,
    bottom: 5,
    fontSize: 21,
  },
  animal: {
    position: 'absolute',
    top: 15,
    alignSelf: 'center',
  },
  photo: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: C.white,
  },
  bush: {
    width: '92%',
    height: 68,
    marginBottom: 12,
  },
  leaf: {
    position: 'absolute',
    borderRadius: 35,
    backgroundColor: '#73B782',
  },
  leafLeft: {
    width: '46%',
    height: 46,
    left: 0,
    bottom: 2,
  },
  leafMiddle: {
    width: '50%',
    height: 54,
    left: '25%',
    bottom: 9,
  },
  leafRight: {
    width: '46%',
    height: 46,
    right: 0,
    bottom: 2,
  },
  bushBase: {
    position: 'absolute',
    bottom: 0,
    left: '4%',
    right: '4%',
    height: 31,
    borderRadius: 18,
    backgroundColor: '#589B68',
    alignItems: 'center',
  },
  decoration: {
    fontSize: 19,
    color: '#FFF2BB',
  },
  nameBadge: {
    position: 'absolute',
    bottom: 2,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: C.white,
  },
  nameText: {
    fontSize: 13,
    color: C.primary,
    fontWeight: '800',
  },
  gardenFooter: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  feedback: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
    color: C.text,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  winningStars: {
    fontSize: 28,
    textAlign: 'center',
  },
  audioMessage: {
    fontSize: 13,
    lineHeight: 21,
    color: C.textSecondary,
    textAlign: 'center',
  },
});
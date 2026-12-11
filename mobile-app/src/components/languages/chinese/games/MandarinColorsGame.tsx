import { useGameCompletion } from '@/components/game-completion';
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

type Phase = 'ready' | 'playing' | 'paused' | 'round' | 'won';

const COLORS = [
  { name: '红色', pinyin: 'hóng sè', fill: '#EF6677' },
  { name: '橙色', pinyin: 'chéng sè', fill: '#F5A450' },
  { name: '黄色', pinyin: 'huáng sè', fill: '#F3CF57' },
  { name: '绿色', pinyin: 'lǜ sè', fill: '#72BD8B' },
  { name: '蓝色', pinyin: 'lán sè', fill: '#71AFE9' },
  { name: '紫色', pinyin: 'zǐ sè', fill: '#AE8BDF' },
];

const GOAL = 3;
const FIELD_HEIGHT = 380;
const NATIVE_DRIVER = Platform.OS !== 'web';

function isForeground() {
  return (
    AppState.currentState == null ||
    AppState.currentState === 'active'
  );
}

function isMandarinVoice(item: Speech.Voice) {
  const language = item.language.replace(/_/g, '-');

  if (/cantonese|粤语|粵語/i.test(item.name)) return false;
  if (/^cmn(?:-|$)/i.test(language)) return true;
  if (!/^zh(?:-|$)/i.test(language)) return false;
  if (/(?:^|-)(HK|MO)(?:-|$)/i.test(language)) return false;

  return (
    /^zh$/i.test(language) ||
    /^zh-(?:CN|SG|TW|Hans|Hant)(?:-|$)/i.test(language)
  );
}

function shuffledOrder() {
  const order = COLORS.map((_, index) => index);

  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }

  return order;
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

function Balloon({
  colorIndex,
  slot,
  gentle,
  reducedMotion,
  onHit,
}: {
  colorIndex: number;
  slot: number;
  gentle: boolean;
  reducedMotion: boolean;
  onHit: (colorIndex: number) => boolean;
}) {
  const float = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const busy = useRef(false);
  const alive = useRef(true);
  const popAnimation =
    useRef<Animated.CompositeAnimation | null>(null);

  const [cycle, setCycle] = useState(0);
  const [popping, setPopping] = useState(false);
  const color = COLORS[colorIndex];

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
      popAnimation.current?.stop();
    };
  }, []);

  useEffect(() => {
    float.stopAnimation();

    if (reducedMotion) {
      float.setValue(slot < 3 ? 0.72 : 0.33);
      return;
    }

    float.setValue(slot < 3 ? 0.66 : 0.25);
    const duration = gentle ? 10500 : 7200;

    const animation = Animated.sequence([
      Animated.timing(float, {
        toValue: 1,
        duration: duration * (slot < 3 ? 0.34 : 0.75),
        useNativeDriver: NATIVE_DRIVER,
        isInteraction: false,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(float, {
            toValue: 0,
            duration: 0,
            useNativeDriver: NATIVE_DRIVER,
            isInteraction: false,
          }),
          Animated.timing(float, {
            toValue: 1,
            duration,
            useNativeDriver: NATIVE_DRIVER,
            isInteraction: false,
          }),
        ])
      ),
    ]);

    animation.start();
    return () => animation.stop();
  }, [cycle, float, gentle, reducedMotion, slot]);

  function hit() {
    if (busy.current || !alive.current) return;
    busy.current = true;

    const correct = onHit(colorIndex);

    if (correct) {
      setPopping(true);

      const animation = Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.18,
          duration: reducedMotion ? 0 : 90,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
        Animated.timing(scale, {
          toValue: 0,
          duration: reducedMotion ? 0 : 160,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
        Animated.delay(180),
      ]);

      popAnimation.current = animation;

      animation.start(({ finished }) => {
        if (!finished || !alive.current) return;

        scale.setValue(1);
        busy.current = false;
        setPopping(false);
        setCycle((value) => value + 1);
      });
    } else {
      const animation = Animated.sequence([
        Animated.timing(scale, {
          toValue: 0.88,
          duration: reducedMotion ? 0 : 100,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: reducedMotion ? 0 : 140,
          useNativeDriver: NATIVE_DRIVER,
          isInteraction: false,
        }),
      ]);

      popAnimation.current = animation;

      animation.start(() => {
        if (alive.current) busy.current = false;
      });
    }
  }

  return (
    <Animated.View
      style={[
        styles.balloonPosition,
        {
          left: `${(slot % 3) * 33.333}%`,
          transform: [
            {
              translateY: float.interpolate({
                inputRange: [0, 1],
                outputRange: [FIELD_HEIGHT + 10, -140],
              }),
            },
          ],
        },
      ]}
    >
      <Animated.View
        style={{
          alignItems: 'center',
          transform: [{ scale }],
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${color.name}气球`}
          onPress={hit}
          style={styles.balloonTouchArea}
        >
          {popping ? (
            <Text style={styles.popStar}>✨</Text>
          ) : (
            <View
              style={[
                styles.balloonBody,
                { backgroundColor: color.fill },
              ]}
            >
              <View style={styles.shine} />

              <View style={styles.face}>
                <Text style={styles.faceText}>• ◡ •</Text>
              </View>

              <View
                style={[
                  styles.knot,
                  { backgroundColor: color.fill },
                ]}
              />
            </View>
          )}

          {!popping && <View style={styles.string} />}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

export default function MandarinColorsGame() {
  const gameCompletion = useGameCompletion('ZH', 'Colors');
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [pops, setPops] = useState(0);
  const [score, setScore] = useState(0);
  const [gentle, setGentle] = useState(true);
  const [sound, setSound] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [order, setOrder] = useState([0, 1, 2, 3, 4, 5]);
  const [message, setMessage] = useState('');
  const [audioMessage, setAudioMessage] = useState('');

  const phaseRef = useRef<Phase>('ready');
  const roundRef = useRef(0);
  const popsRef = useRef(0);
  const focused = useRef(false);
  const foreground = useRef(true);
  const mounted = useRef(true);
  const soundRef = useRef(true);
  const voice = useRef<Speech.Voice | undefined>(undefined);
  const speechVersion = useRef(0);

  const target = COLORS[round];
  const collected =
    round + (phase === 'round' || phase === 'won' ? 1 : 0);

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    if (mounted.current) setPhase(next);
  }, []);

  const stopSpeech = useCallback(() => {
    speechVersion.current += 1;
    return Speech.stop().catch(() => {});
  }, []);

  const loadVoice = useCallback(async () => {
    const voices = await Speech.getAvailableVoicesAsync();
    const mandarin = voices.filter(isMandarinVoice);

    const preferred = mandarin.filter((item) => {
      const language = item.language.replace(/_/g, '-');
      return /(?:^|-)(CN|Hans)(?:-|$)/i.test(language);
    });

    const selected =
      preferred.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      preferred[0] ??
      mandarin.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      mandarin[0];

    if (mounted.current) voice.current = selected;
    return selected;
  }, []);

  const say = useCallback(async (text: string) => {
    if (
      !mounted.current ||
      !focused.current ||
      !foreground.current ||
      !soundRef.current
    ) {
      return;
    }

    const version = ++speechVersion.current;
    setAudioMessage('');

    function canSpeak() {
      return (
        mounted.current &&
        focused.current &&
        foreground.current &&
        soundRef.current &&
        speechVersion.current === version
      );
    }

    function reportError() {
      if (canSpeak()) {
        setAudioMessage(
          '语音暂时无法播放。你可以看颜色提示继续游戏。'
        );
      }
    }

    try {
      await Speech.stop();
      if (!canSpeak()) return;

      let selected = voice.current;
      if (!selected) selected = await loadVoice();

      if (!canSpeak()) return;

      if (!selected) {
        setAudioMessage(
          '此设备没有可用的普通话语音。你可以看颜色提示继续游戏。'
        );
        return;
      }

      Speech.speak(text, {
        language: selected.language,
        voice: selected.identifier,
        rate: 0.83,
        pitch: 1,
        volume: 1,
        onError: reportError,
      });
    } catch {
      reportError();
    }
  }, [loadVoice]);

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
      }
    );

    return () => {
      mounted.current = false;
      subscription.remove();
      void stopSpeech();
    };
  }, [loadVoice, stopSpeech]);

  const pause = useCallback(() => {
    void stopSpeech();

    if (phaseRef.current === 'playing') {
      changePhase('paused');
    }
  }, [changePhase, stopSpeech]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      foreground.current = isForeground();

      if (!foreground.current) pause();

      const subscription = AppState.addEventListener(
        'change',
        (state) => {
          foreground.current = state === 'active';
          if (!foreground.current) pause();
        }
      );

      return () => {
        focused.current = false;
        subscription.remove();
        pause();
      };
    }, [pause])
  );

  function begin(nextRound: number, resetScore = false) {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(score, () => begin(nextRound, resetScore));
        return;
      }
    }
    gameCompletion.reset();

    if (
      !focused.current ||
      !foreground.current ||
      nextRound < 0 ||
      nextRound >= COLORS.length
    ) {
      return;
    }

    roundRef.current = nextRound;
    popsRef.current = 0;
    setRound(nextRound);
    setPops(0);
    setOrder(shuffledOrder());
    setMessage('点一点，找到正确颜色的气球！');
    setAudioMessage('');

    if (resetScore) setScore(0);

    changePhase('playing');
    void say(`点破三个${COLORS[nextRound].name}气球！`);
  }

  function hitBalloon(colorIndex: number) {
    if (
      phaseRef.current !== 'playing' ||
      !focused.current ||
      !foreground.current
    ) {
      return false;
    }

    const currentRound = roundRef.current;
    const wanted = COLORS[currentRound];

    if (colorIndex !== currentRound) {
      setMessage(
        `这是${COLORS[colorIndex].name}气球。` +
        `请找${wanted.name}气球！`
      );

      void say(`请找${wanted.name}气球。`);
      return false;
    }

    const next = popsRef.current + 1;
    popsRef.current = next;
    setPops(next);
    setScore((value) => value + 10);

    if (next === GOAL) {
      const finalRound = currentRound === COLORS.length - 1;

      changePhase(finalRound ? 'won' : 'round');
      setMessage('');

      void say(
        finalRound
          ? '真棒！你的彩虹完成了！'
          : `真棒！你找到了${wanted.name}！`
      );
    } else {
      setMessage(`✨ ${wanted.name}！${next} / ${GOAL} · +10 分`);
      void say(wanted.name);
    }

    return true;
  }

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    setAudioMessage('');

    if (next && phaseRef.current === 'playing') {
      void say(`点破${COLORS[roundRef.current].name}气球！`);
    } else {
      void stopSpeech();
    }
  }

  function hearClue() {
    soundRef.current = true;
    setSound(true);
    void say(`点破三个${COLORS[roundRef.current].name}气球！`);
  }

  function openGames() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(score, () => openGames());
        return;
      }
    }

    pause();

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
        void gameCompletion.finish(score, () => goBack());
        return;
      }
    }

    pause();

    if (router.canGoBack()) {
      router.back();
    } else {
      openGames();
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <View style={styles.topBar}>
            <GameButton
              title="← 返回"
              onPress={goBack}
              secondary
            />

            <Text style={styles.score}>⭐ {score}</Text>

            <GameButton
              title={sound ? '语音：开' : '语音：关'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>彩虹气球</Text>

          <View style={styles.rainbowRow}>
            {COLORS.map((color, index) => (
              <View
                key={color.name}
                accessible
                accessibilityLabel={
                  index < collected
                    ? `已经找到${color.name}`
                    : `还没有找到${color.name}`
                }
                style={[
                  styles.rainbowPiece,
                  {
                    backgroundColor:
                      index < collected ? color.fill : '#E4E8EE',
                  },
                ]}
              >
                <Text style={styles.check}>
                  {index < collected ? '✓' : ''}
                </Text>
              </View>
            ))}
          </View>

          {phase === 'ready' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🎈 🌈 🎈</Text>

              <Text style={styles.heading}>
                给彩虹涂上颜色吧！
              </Text>

              <Text style={styles.description}>
                听一听颜色的名字，再点破三个相同颜色的气球。
              </Text>

              <View style={styles.speedRow}>
                <GameButton
                  title={gentle ? '✓ 慢速' : '慢速'}
                  onPress={() => setGentle(true)}
                  secondary
                />
                <GameButton
                  title={!gentle ? '✓ 快速' : '快速'}
                  onPress={() => setGentle(false)}
                  secondary
                />
              </View>

              <GameButton
                title="开始游戏 →"
                onPress={() => begin(0, true)}
              />
            </View>
          )}

          {phase === 'playing' && (
            <>
              <View style={styles.clue}>
                <View
                  style={[
                    styles.colorSample,
                    { backgroundColor: target.fill },
                  ]}
                />

                <View style={styles.clueWords}>
                  <Text style={styles.clueTitle}>
                    {target.name}气球
                  </Text>

                  <Text style={styles.pinyin}>
                    {target.pinyin}
                  </Text>

                  <Text style={styles.smallText}>
                    {pops} / {GOAL} 个气球
                  </Text>
                </View>

                <GameButton
                  title="听一听"
                  onPress={hearClue}
                  secondary
                />
              </View>

              <View style={styles.sky}>
                <View
                  pointerEvents="none"
                  style={styles.skyDecorations}
                >
                  <Text style={styles.cloud}>☁️</Text>
                  <Text style={styles.sun}>☀️</Text>
                  <Text style={styles.cloud}>☁️</Text>
                </View>

                <View pointerEvents="none" style={styles.hill} />

                {order.map((colorIndex, slot) => (
                  <Balloon
                    key={`${round}-${colorIndex}`}
                    colorIndex={colorIndex}
                    slot={slot}
                    gentle={gentle}
                    reducedMotion={reducedMotion}
                    onHit={hitBalloon}
                  />
                ))}
              </View>

              <Text
                accessibilityLiveRegion="polite"
                style={styles.feedback}
              >
                {message}
              </Text>

              <GameButton
                title="暂停"
                secondary
                onPress={pause}
              />
            </>
          )}

          {phase === 'paused' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🌤️</Text>

              <Text style={styles.heading}>休息一下</Text>

              <Text style={styles.description}>
                你找到的颜色和得分都保留着。
              </Text>

              <GameButton
                title="继续游戏 →"
                onPress={() => {
                  if (
                    !focused.current ||
                    !foreground.current ||
                    phaseRef.current !== 'paused'
                  ) {
                    return;
                  }

                  changePhase('playing');
                  void say(
                    `点破${COLORS[roundRef.current].name}气球！`
                  );
                }}
              />

              <GameButton
                title="重新开始"
                onPress={() => begin(0, true)}
                secondary
              />
            </View>
          )}

          {phase === 'round' && (
            <View style={styles.card}>
              <View
                style={[
                  styles.rewardCircle,
                  { backgroundColor: target.fill },
                ]}
              >
                <Text style={styles.rewardStar}>⭐</Text>
              </View>

              <Text style={styles.heading}>
                你找到了{target.name}！
              </Text>

              <Text style={styles.rewardPinyin}>
                {target.pinyin}
              </Text>

              <GameButton
                title="下一个颜色 →"
                onPress={() => {
                  if (phaseRef.current === 'round') {
                    begin(roundRef.current + 1);
                  }
                }}
              />
            </View>
          )}

          {phase === 'won' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🌈 🏆</Text>

              <Text style={styles.heading}>
                你的彩虹完成了！
              </Text>

              <Text style={styles.description}>
                点破气球：{COLORS.length * GOAL}
                {' · '}
                得分：{score}
              </Text>

              <GameButton
                title="再玩一次 ↻"
                onPress={() => begin(0, true)}
              />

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
              style={styles.feedback}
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
    padding: 16,
    paddingBottom: 32,
  },
  panel: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  score: {
    fontSize: 20,
    fontWeight: '800',
    color: C.primary,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
    marginVertical: 22,
  },
  button: {
    minHeight: 48,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    color: C.white,
  },
  secondaryButton: {
    backgroundColor: C.blue,
  },
  secondaryText: {
    color: C.primary,
  },
  pressed: {
    opacity: 0.8,
  },
  rainbowRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 18,
  },
  rainbowPiece: {
    flex: 1,
    height: 31,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  check: {
    color: '#263247',
    fontSize: 19,
    fontWeight: '800',
  },
  card: {
    borderRadius: 28,
    padding: 24,
    backgroundColor: C.white,
    gap: 20,
  },
  hero: {
    fontSize: 46,
    textAlign: 'center',
    marginVertical: 12,
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: C.primary,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    lineHeight: 25,
    color: C.textSecondary,
    textAlign: 'center',
  },
  speedRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    flexWrap: 'wrap',
  },
  clue: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: C.white,
    padding: 12,
    borderRadius: 22,
    marginBottom: 14,
  },
  colorSample: {
    width: 39,
    height: 39,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  clueWords: {
    flex: 1,
    minWidth: 100,
  },
  clueTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: C.text,
  },
  pinyin: {
    fontSize: 14,
    lineHeight: 21,
    color: C.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  rewardPinyin: {
    fontSize: 20,
    color: C.primary,
    textAlign: 'center',
    fontWeight: '600',
  },
  smallText: {
    fontSize: 13,
    color: C.textSecondary,
    marginTop: 4,
  },
  sky: {
    height: FIELD_HEIGHT,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#DDF2FF',
  },
  skyDecorations: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  cloud: {
    fontSize: 41,
  },
  sun: {
    fontSize: 48,
  },
  hill: {
    position: 'absolute',
    bottom: -70,
    left: -30,
    right: -30,
    height: 130,
    backgroundColor: '#C5E4B8',
    borderTopLeftRadius: 180,
    borderTopRightRadius: 180,
  },
  balloonPosition: {
    position: 'absolute',
    top: 0,
    width: '33.333%',
    alignItems: 'center',
  },
  balloonTouchArea: {
    width: 82,
    height: 126,
    alignItems: 'center',
  },
  balloonBody: {
    width: 72,
    height: 85,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(50,60,80,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shine: {
    position: 'absolute',
    top: 13,
    left: 12,
    width: 11,
    height: 25,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.55)',
    transform: [{ rotate: '20deg' }],
  },
  face: {
    marginTop: 15,
  },
  faceText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#354052',
  },
  knot: {
    position: 'absolute',
    bottom: -5,
    width: 11,
    height: 11,
    transform: [{ rotate: '45deg' }],
  },
  string: {
    height: 35,
    width: 2,
    marginTop: 5,
    backgroundColor: '#8DA1AF',
  },
  popStar: {
    fontSize: 58,
  },
  feedback: {
    fontSize: 15,
    lineHeight: 23,
    color: C.text,
    textAlign: 'center',
    marginVertical: 14,
  },
  rewardCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardStar: {
    fontSize: 47,
  },
});
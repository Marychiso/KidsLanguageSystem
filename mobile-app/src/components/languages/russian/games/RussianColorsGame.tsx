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
  { name: 'красный', plural: 'красные', three: 'красных', fill: '#EF6677' },
  { name: 'оранжевый', plural: 'оранжевые', three: 'оранжевых', fill: '#F5A450' },
  { name: 'жёлтый', plural: 'жёлтые', three: 'жёлтых', fill: '#F3CF57' },
  { name: 'зелёный', plural: 'зелёные', three: 'зелёных', fill: '#72BD8B' },
  { name: 'синий', plural: 'синие', three: 'синих', fill: '#5785D7' },
  { name: 'фиолетовый', plural: 'фиолетовые', three: 'фиолетовых', fill: '#AE8BDF' },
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

function clueFor(index: number) {
  return `Лопни три ${COLORS[index].three} шарика!`;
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
    if (busy.current) return;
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
          accessibilityLabel={`${color.name} шарик`}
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

export default function RussianColorsGame() {
  const gameCompletion = useGameCompletion('RU', 'Colors');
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

    const russian = voices.filter((item) =>
      /^ru(?:[-_]|$)/i.test(item.language)
    );
    const russianRU = russian.filter((item) =>
      /^ru[-_]RU$/i.test(item.language)
    );

    const selected =
      russianRU.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      russianRU[0] ??
      russian.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      russian[0];

    if (mounted.current) {
      voice.current = selected;
    }

    return selected;
  }, []);

  const say = useCallback(
    async (text: string) => {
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
            'Не удалось воспроизвести речь. ' +
              'Посмотри на образец нужного цвета.'
          );
        }
      }

      try {
        await Speech.stop();
        if (!canSpeak()) return;

        let selected = voice.current;

        if (!selected) {
          selected = await loadVoice();
        }

        if (!canSpeak()) return;

        if (!selected) {
          setAudioMessage(
            'На этом устройстве нет русского голоса. ' +
              'Ты можешь продолжать игру по образцу цвета.'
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
    },
    [loadVoice]
  );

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

    popsRef.current = 0;
    setRound(nextRound);
    setPops(0);
    setOrder(shuffledOrder());
    setMessage('Нажимай на шарики нужного цвета!');
    setAudioMessage('');

    if (resetScore) setScore(0);

    changePhase('playing');
    void say(clueFor(nextRound));
  }

  function hitBalloon(colorIndex: number) {
    if (
      phaseRef.current !== 'playing' ||
      !focused.current ||
      !foreground.current
    ) {
      return false;
    }

    if (colorIndex !== round) {
      setMessage(
        `Этот шарик ${COLORS[colorIndex].name}. ` +
          `Ищи ${target.plural} шарики!`
      );

      void say(`Ищи ${target.plural} шарики.`);
      return false;
    }

    const next = popsRef.current + 1;
    popsRef.current = next;
    setPops(next);
    setScore((value) => value + 10);

    if (next === GOAL) {
      const finalRound = round === COLORS.length - 1;

      changePhase(finalRound ? 'won' : 'round');
      setMessage('');

      void say(
        finalRound
          ? 'Молодец! Все цвета собраны!'
          : `Отлично! Это ${target.name} цвет!`
      );
    } else {
      setMessage(`Лопнул! ${next} из ${GOAL}`);
      void say(target.name);
    }

    return true;
  }

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    setAudioMessage('');

    if (next && phaseRef.current === 'playing') {
      void say(clueFor(round));
    } else {
      void stopSpeech();
    }
  }

  function hearClue() {
    soundRef.current = true;
    setSound(true);
    void say(clueFor(round));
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
      router.replace('/mary/learning');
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
              title="← Назад"
              onPress={goBack}
              secondary
            />

            <Text style={styles.score}>⭐ {score}</Text>

            <GameButton
              title={sound ? 'Голос включён' : 'Голос выключен'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>
            Радужные шарики
          </Text>

          <View style={styles.rainbowRow}>
            {COLORS.map((color, index) => (
              <View
                key={color.name}
                accessible
                accessibilityLabel={
                  index < collected
                    ? `${color.name} цвет: найден`
                    : `${color.name} цвет: ещё не найден`
                }
                style={[
                  styles.rainbowPiece,
                  {
                    backgroundColor:
                      index < collected
                        ? color.fill
                        : '#E4E8EE',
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
                Соберём все цвета!
              </Text>

              <Text style={styles.description}>
                Послушай название цвета.
                Лопни три шарика этого цвета.
              </Text>

              <View style={styles.speedRow}>
                <GameButton
                  title={gentle ? '✓ Медленно' : 'Медленно'}
                  onPress={() => setGentle(true)}
                  secondary
                />

                <GameButton
                  title={!gentle ? '✓ Быстро' : 'Быстро'}
                  onPress={() => setGentle(false)}
                  secondary
                />
              </View>

              <GameButton
                title="Играть →"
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
                    Ищи {target.plural} шарики!
                  </Text>

                  <Text style={styles.smallText}>
                    {pops} / {GOAL}
                    {' · '}
                    Раунд {round + 1} из {COLORS.length}
                  </Text>
                </View>

                <GameButton
                  title="Слушать"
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

                <View
                  pointerEvents="none"
                  style={styles.hill}
                />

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
                title="Пауза"
                secondary
                onPress={pause}
              />
            </>
          )}

          {phase === 'paused' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🌤️</Text>

              <Text style={styles.heading}>
                Небольшая пауза
              </Text>

              <Text style={styles.description}>
                Все собранные цвета и очки сохранены
                до продолжения игры.
              </Text>

              <GameButton
                title="Продолжить →"
                onPress={() => {
                  if (
                    !focused.current ||
                    !foreground.current ||
                    phaseRef.current !== 'paused'
                  ) {
                    return;
                  }

                  changePhase('playing');
                  void say(clueFor(round));
                }}
              />

              <GameButton
                title="Начать заново"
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
                Отлично! Это {target.name} цвет!
              </Text>

              <GameButton
                title="Следующий цвет →"
                onPress={() => {
                  if (phaseRef.current === 'round') {
                    begin(round + 1);
                  }
                }}
              />
            </View>
          )}

          {phase === 'won' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🌈 🏆</Text>

              <Text style={styles.heading}>
                Все цвета собраны!
              </Text>

              <Text style={styles.description}>
                Лопнуло шариков: {COLORS.length * GOAL}
                {' · '}
                Очки: {score}
              </Text>

              <GameButton
                title="Играть снова ↻"
                onPress={() => begin(0, true)}
              />

              <GameButton
                title="Завершить"
                onPress={goBack}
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
    maxWidth: '100%',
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
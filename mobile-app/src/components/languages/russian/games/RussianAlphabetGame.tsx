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
  PanResponder,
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

const STATIONS = [
  ['А', 'Б', 'В'],
  ['Г', 'Д', 'Е'],
  ['Ё', 'Ж', 'З'],
  ['И', 'Й', 'К'],
  ['Л', 'М', 'Н'],
  ['О', 'П', 'Р'],
  ['С', 'Т', 'У'],
  ['Ф', 'Х', 'Ц'],
  ['Ч', 'Ш', 'Щ'],
  ['Ъ', 'Ы', 'Ь'],
  ['Э', 'Ю', 'Я'],
];

const LETTER_NAMES: Record<string, string> = {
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

const CARRIAGE_COLORS = ['#A5CBEA', '#C2AFE7', '#F2C783'];
const TRAIN_TOP = 82;
const CARRIAGE_HEIGHT = 96;
const TILE_TOP = 262;
const TILE_SIZE = 60;

type Phase =
  | 'ready'
  | 'playing'
  | 'paused'
  | 'departing'
  | 'complete'
  | 'won';

function isForeground() {
  return (
    AppState.currentState == null ||
    AppState.currentState === 'active'
  );
}

function shuffled(letters: string[]) {
  const result = [...letters];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function Button({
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

type TileProps = {
  letter: string;
  centerX: number;
  selected: boolean;
  onSelect: () => void;
  onDrop: (x: number, y: number) => void;
  onDragging: (dragging: boolean) => void;
};

function LetterTile(props: TileProps) {
  const { letter, centerX, selected } = props;
  const latest = useRef(props);
  latest.current = props;

  const position = useRef(new Animated.ValueXY()).current;
  const moved = useRef(false);
  const [dragging, setDragging] = useState(false);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        moved.current = false;
        latest.current.onDragging(true);
      },

      onPanResponderMove: (_, gesture) => {
        if (
          !moved.current &&
          Math.hypot(gesture.dx, gesture.dy) > 5
        ) {
          moved.current = true;
          setDragging(true);
        }

        if (moved.current) {
          position.setValue({
            x: gesture.dx,
            y: gesture.dy,
          });
        }
      },

      onPanResponderRelease: (_, gesture) => {
        position.setValue({ x: 0, y: 0 });
        setDragging(false);
        latest.current.onDragging(false);

        if (moved.current) {
          latest.current.onDrop(
            latest.current.centerX + gesture.dx,
            TILE_TOP + TILE_SIZE / 2 + gesture.dy
          );
        } else {
          latest.current.onSelect();
        }
      },

      onPanResponderTerminate: () => {
        moved.current = false;
        position.setValue({ x: 0, y: 0 });
        setDragging(false);
        latest.current.onDragging(false);
      },

      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  return (
    <Animated.View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Выбрать букву ${LETTER_NAMES[letter]}`}
      accessibilityState={{ selected }}
      accessibilityActions={[
        { name: 'activate', label: 'Выбрать' },
      ]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') {
          latest.current.onSelect();
        }
      }}
      style={[
        styles.tile,
        selected && styles.selectedTile,
        {
          left: centerX - TILE_SIZE / 2,
          zIndex: dragging ? 20 : 5,
          transform: position.getTranslateTransform(),
        },
      ]}
    >
      <Text style={styles.tileText}>{letter}</Text>
    </Animated.View>
  );
}

export default function RussianAlphabetGame() {
  const gameCompletion = useGameCompletion('RU', 'Alphabet');
  const [phase, setPhase] = useState<Phase>('ready');
  const [station, setStation] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [boardWidth, setBoardWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sound, setSound] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [voiceMessage, setVoiceMessage] = useState('');

  const alive = useRef(true);
  const focused = useRef(false);
  const foreground = useRef(isForeground());
  const phaseRef = useRef<Phase>('ready');
  const stationRef = useRef(0);
  const placedRef = useRef<string[]>([]);
  const soundRef = useRef(true);
  const voice = useRef<Speech.Voice | undefined>(undefined);
  const speechRequest = useRef(0);
  const trainX = useRef(new Animated.Value(0)).current;

  const letters = STATIONS[station];
  const stationFinished =
    phase === 'departing' ||
    phase === 'complete' ||
    phase === 'won';
  const stars = station + (stationFinished ? 1 : 0);
  const showBoard =
    phase === 'playing' || phase === 'departing';

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    if (alive.current) setPhase(next);
  }, []);

  const stopSpeech = useCallback(() => {
    speechRequest.current += 1;
    void Speech.stop().catch(() => {});
  }, []);

  const loadVoice = useCallback(async () => {
    if (voice.current) return voice.current;

    try {
      const voices = await Speech.getAvailableVoicesAsync();

      const russian = voices.filter((item) =>
        /^ru(?:[-_]|$)/i.test(item.language)
      );
      const russianRU = russian.filter((item) =>
        /^ru[-_]RU$/i.test(item.language)
      );

      const chosen =
        russianRU.find(
          (item) => item.quality === Speech.VoiceQuality.Enhanced
        ) ??
        russianRU[0] ??
        russian.find(
          (item) => item.quality === Speech.VoiceQuality.Enhanced
        ) ??
        russian[0];

      if (alive.current) {
        voice.current = chosen;
        setVoiceMessage(
          chosen
            ? ''
            : 'На этом устройстве нет русского голоса. Можно продолжать игру без озвучивания.'
        );
      }

      return chosen;
    } catch {
      if (alive.current) {
        setVoiceMessage(
          'Не удалось загрузить русский голос. Можно продолжать игру.'
        );
      }

      return undefined;
    }
  }, []);

  const say = useCallback(
    async (text: string) => {
      if (
        !alive.current ||
        !focused.current ||
        !foreground.current ||
        !soundRef.current
      ) {
        return;
      }

      const request = ++speechRequest.current;

      const canSpeak = () =>
        alive.current &&
        focused.current &&
        foreground.current &&
        soundRef.current &&
        request === speechRequest.current;

      function reportError() {
        if (canSpeak()) {
          setVoiceMessage(
            'Не удалось воспроизвести речь. Можно продолжать игру.'
          );
        }
      }

      try {
        await Speech.stop();
        if (!canSpeak()) return;

        const selectedVoice = await loadVoice();
        if (!canSpeak() || !selectedVoice) return;

        setVoiceMessage('');

        Speech.speak(text, {
          language: selectedVoice.language,
          voice: selectedVoice.identifier,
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
    alive.current = true;
    void loadVoice();

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (alive.current) setReduceMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (alive.current) setReduceMotion(enabled);
      }
    );

    return () => {
      alive.current = false;
      subscription.remove();
      stopSpeech();
      trainX.stopAnimation();
    };
  }, [loadVoice, stopSpeech, trainX]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      foreground.current = isForeground();

      function pauseIfNeeded() {
        stopSpeech();

        if (!alive.current) return;

        setDragging(false);

        if (phaseRef.current === 'playing') {
          changePhase('paused');
        } else if (phaseRef.current === 'departing') {
          trainX.stopAnimation();
          changePhase(
            stationRef.current === STATIONS.length - 1
              ? 'won'
              : 'complete'
          );
        }
      }

      if (!foreground.current) pauseIfNeeded();

      const subscription = AppState.addEventListener(
        'change',
        (state) => {
          foreground.current = state === 'active';
          if (!foreground.current) pauseIfNeeded();
        }
      );

      return () => {
        focused.current = false;
        subscription.remove();
        pauseIfNeeded();
      };
    }, [changePhase, stopSpeech, trainX])
  );

  useEffect(() => {
    if (phase !== 'departing') return;

    const finish = () => {
      if (alive.current && phaseRef.current === 'departing') {
        changePhase(
          station === STATIONS.length - 1 ? 'won' : 'complete'
        );
      }
    };

    if (
      reduceMotion ||
      !focused.current ||
      !foreground.current
    ) {
      finish();
      return;
    }

    const animation = Animated.sequence([
      Animated.delay(450),
      Animated.timing(trainX, {
        toValue: boardWidth + 50,
        duration: 1300,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    ]);

    animation.start(({ finished }) => {
      if (finished) finish();
    });

    return () => animation.stop();
  }, [
    phase,
    station,
    boardWidth,
    reduceMotion,
    trainX,
    changePhase,
  ]);

  function canInteract() {
    return (
      alive.current &&
      focused.current &&
      foreground.current &&
      phaseRef.current === 'playing'
    );
  }

  function begin(nextStation: number) {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => begin(nextStation));
        return;
      }
    }
    gameCompletion.reset();

    if (
      !alive.current ||
      !focused.current ||
      !foreground.current ||
      nextStation < 0 ||
      nextStation >= STATIONS.length
    ) {
      return;
    }

    const nextLetters = STATIONS[nextStation];

    trainX.stopAnimation();
    trainX.setValue(0);
    stationRef.current = nextStation;
    placedRef.current = [];

    setPlaced([]);
    setSelected(null);
    setDragging(false);
    setStation(nextStation);
    setChoices(shuffled(nextLetters.slice(1)));
    setFeedback('Поставь каждую букву в нужный вагон.');
    changePhase('playing');

    void say(
      `Первая буква — ${LETTER_NAMES[nextLetters[0]]}. ` +
        'Какая буква идёт дальше?'
    );
  }

  function selectLetter(letter: string) {
    if (
      !canInteract() ||
      placedRef.current.includes(letter)
    ) {
      return;
    }

    setSelected(letter);
    setFeedback(`Нажми на вагон для буквы ${letter}.`);
    void say(`Буква ${LETTER_NAMES[letter]}.`);
  }

  function placeLetter(letter: string, index: number) {
    const currentLetters = STATIONS[stationRef.current];

    if (
      !canInteract() ||
      index < 0 ||
      index >= currentLetters.length ||
      !currentLetters.slice(1).includes(letter) ||
      placedRef.current.includes(letter)
    ) {
      return;
    }

    if (
      index === 0 ||
      placedRef.current.includes(currentLetters[index])
    ) {
      setFeedback(
        'В этом вагоне уже есть буква. Выбери пустой вагон.'
      );
      return;
    }

    if (letter !== currentLetters[index]) {
      setFeedback(
        'Попробуй другой вагон. Вспомни порядок букв!'
      );
      void say('Попробуй другой вагон.');
      return;
    }

    const next = [...placedRef.current, letter];
    placedRef.current = next;
    setPlaced(next);
    setSelected(null);
    setDragging(false);

    if (next.length === currentLetters.length - 1) {
      changePhase('departing');
      setFeedback('Все на борт!');

      void say(
        `${currentLetters
          .map((item) => LETTER_NAMES[item])
          .join(', ')}. Все на борт!`
      );
    } else {
      setFeedback(`Отлично! Буква ${letter} на своём месте.`);
      void say(
        `Отлично! Буква ${LETTER_NAMES[letter]} на своём месте.`
      );
    }
  }

  function dropLetter(letter: string, x: number, y: number) {
    if (!canInteract() || boardWidth <= 0) return;

    if (
      x < 0 ||
      x >= boardWidth ||
      y < TRAIN_TOP - 10 ||
      y > TRAIN_TOP + CARRIAGE_HEIGHT + 10
    ) {
      setFeedback('Перетащи букву на пустой вагон.');
      return;
    }

    const currentLetters = STATIONS[stationRef.current];
    const index = Math.floor(
      (x / boardWidth) * currentLetters.length
    );

    placeLetter(letter, index);
  }

  function toggleSound() {
    soundRef.current = !soundRef.current;
    setSound(soundRef.current);

    if (soundRef.current) {
      if (phaseRef.current === 'playing') {
        const first = STATIONS[stationRef.current][0];
        void say(`Первая буква — ${LETTER_NAMES[first]}.`);
      } else {
        void loadVoice();
      }
    } else {
      stopSpeech();
    }
  }

  function goBack() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => goBack());
        return;
      }
    }

    stopSpeech();
    trainX.stopAnimation();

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
        scrollEnabled={!dragging}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <View style={styles.topBar}>
            <Button
              title="← Назад"
              onPress={goBack}
              secondary
            />

            <Text style={styles.score}>⭐ {stars}</Text>

            <Button
              title={sound ? 'Голос: вкл.' : 'Голос: выкл.'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>
            Поезд с буквами
          </Text>

          {sound && voiceMessage !== '' && (
            <Text
              accessibilityLiveRegion="polite"
              style={styles.small}
            >
              {voiceMessage}
            </Text>
          )}

          {phase === 'ready' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚂 🔤</Text>

              <Text style={styles.heading}>
                Все на борт!
              </Text>

              <Text style={styles.description}>
                Поставь недостающие буквы в вагоны.
                Отправляйся в путешествие от А до Я!
              </Text>

              <Text style={styles.small}>
                33 буквы · 11 станций · Без таймера
              </Text>

              <Button
                title="Начать путешествие →"
                onPress={() => begin(0)}
              />
            </View>
          )}

          {showBoard && (
            <>
              <View style={styles.clue}>
                <Text style={styles.heading}>
                  Станция {station + 1} из {STATIONS.length}
                </Text>

                <Text style={styles.description}>
                  Первая буква — {letters[0]}.
                  Какая буква идёт дальше?
                </Text>
              </View>

              <View
                style={styles.board}
                onLayout={(event) => {
                  const width = event.nativeEvent.layout.width;

                  if (width !== boardWidth) {
                    setDragging(false);
                    setBoardWidth(width);
                  }
                }}
              >
                <View
                  pointerEvents="none"
                  style={styles.scenery}
                >
                  <Text style={styles.cloud}>☁️</Text>
                  <Text style={styles.stationSign}>🚉</Text>
                  <Text style={styles.cloud}>☁️</Text>
                </View>

                <View
                  pointerEvents="none"
                  style={styles.ground}
                />
                <View
                  pointerEvents="none"
                  style={styles.rail}
                />

                <Animated.View
                  style={[
                    styles.train,
                    { transform: [{ translateX: trainX }] },
                  ]}
                >
                  {letters.map((letter, index) => {
                    const filled =
                      index === 0 || placed.includes(letter);
                    const disabled =
                      filled || phase !== 'playing';

                    return (
                      <View
                        key={letter}
                        style={styles.carriageColumn}
                      >
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            filled
                              ? `Вагон ${index + 1}, буква ${LETTER_NAMES[letter]}`
                              : `Вагон ${index + 1}, пустой`
                          }
                          accessibilityState={{ disabled }}
                          disabled={disabled}
                          onPress={() => {
                            if (!canInteract()) return;

                            if (selected) {
                              placeLetter(selected, index);
                            } else {
                              setFeedback(
                                'Сначала выбери букву внизу.'
                              );
                            }
                          }}
                          style={[
                            styles.carriage,
                            {
                              backgroundColor:
                                CARRIAGE_COLORS[index],
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.window,
                              !filled && styles.emptyWindow,
                            ]}
                          >
                            <Text style={styles.carriageLetter}>
                              {filled ? letter : '?'}
                            </Text>
                          </View>
                        </Pressable>

                        <View
                          pointerEvents="none"
                          style={styles.wheels}
                        >
                          <View style={styles.wheel} />
                          <View style={styles.wheel} />
                        </View>
                      </View>
                    );
                  })}
                </Animated.View>

                <View
                  pointerEvents="none"
                  style={styles.tray}
                >
                  <Text style={styles.trayLabel}>
                    {phase === 'departing'
                      ? '✨ Все на борт! ✨'
                      : 'Твои буквы'}
                  </Text>
                </View>

                {phase === 'playing' &&
                  boardWidth > 0 &&
                  choices.map((letter, index) => {
                    if (placed.includes(letter)) return null;

                    return (
                      <LetterTile
                        key={`${station}-${letter}-${boardWidth}`}
                        letter={letter}
                        centerX={
                          (boardWidth * (index + 1)) /
                          (choices.length + 1)
                        }
                        selected={selected === letter}
                        onSelect={() => selectLetter(letter)}
                        onDrop={(x, y) =>
                          dropLetter(letter, x, y)
                        }
                        onDragging={(value) => {
                          if (alive.current) {
                            setDragging(value);
                          }
                        }}
                      />
                    );
                  })}
              </View>

              <Text
                accessibilityLiveRegion="polite"
                style={styles.feedback}
              >
                {feedback}
              </Text>

              {phase === 'playing' && (
                <>
                  <Text style={styles.small}>
                    Перетащи букву или нажми на неё,
                    а затем на нужный вагон.
                  </Text>

                  {station === 9 && (
                    <Text style={styles.small}>
                      Ъ — твёрдый знак. Ь — мягкий знак.
                      У этих букв нет собственного звука.
                    </Text>
                  )}

                  <Button
                    title="Пауза"
                    secondary
                    onPress={() => {
                      if (!canInteract()) return;

                      stopSpeech();
                      setDragging(false);
                      changePhase('paused');
                    }}
                  />
                </>
              )}
            </>
          )}

          {phase === 'paused' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚉</Text>

              <Text style={styles.heading}>
                Пауза на станции
              </Text>

              <Button
                title="Продолжить →"
                onPress={() => {
                  if (
                    phaseRef.current !== 'paused' ||
                    !focused.current ||
                    !foreground.current
                  ) {
                    return;
                  }

                  changePhase('playing');

                  const first = STATIONS[stationRef.current][0];
                  void say(
                    `Первая буква — ${LETTER_NAMES[first]}. ` +
                      'Поставь остальные буквы по порядку.'
                  );
                }}
              />

              <Button
                title="Начать заново"
                onPress={() => begin(0)}
                secondary
              />
            </View>
          )}

          {phase === 'complete' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚂 ⭐</Text>

              <Text style={styles.heading}>
                Все буквы на местах!
              </Text>

              <Text style={styles.completedLetters}>
                {letters.join('   ')}
              </Text>

              <Button
                title="Следующая станция →"
                onPress={() => {
                  if (phaseRef.current === 'complete') {
                    begin(stationRef.current + 1);
                  }
                }}
              />
            </View>
          )}

          {phase === 'won' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🏆 🚂</Text>

              <Text style={styles.heading}>
                Путешествие от А до Я завершено!
              </Text>

              <Text style={styles.description}>
                Все {STATIONS.length} станций пройдены.
                У тебя {STATIONS.length} звёзд!
              </Text>

              <Button
                title="Играть снова ↻"
                onPress={() => begin(0)}
              />

              <Button
                title="Завершить"
                onPress={goBack}
                secondary
              />
            </View>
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
    maxWidth: 460,
    alignSelf: 'center',
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  score: {
    color: C.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  title: {
    color: C.text,
    fontSize: 27,
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 10,
  },
  button: {
    minHeight: 46,
    maxWidth: '100%',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 17,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '800',
    color: C.white,
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: C.blue,
  },
  secondaryText: {
    color: C.primary,
  },
  pressed: {
    opacity: 0.75,
  },
  card: {
    padding: 22,
    borderRadius: 26,
    gap: 18,
    backgroundColor: C.white,
  },
  hero: {
    fontSize: 46,
    textAlign: 'center',
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: C.primary,
    textAlign: 'center',
  },
  description: {
    color: C.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  small: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  clue: {
    padding: 14,
    gap: 6,
    borderRadius: 20,
    backgroundColor: C.white,
  },
  board: {
    height: 340,
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E0F2FF',
  },
  scenery: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  cloud: {
    fontSize: 30,
  },
  stationSign: {
    fontSize: 43,
  },
  ground: {
    position: 'absolute',
    top: 181,
    height: 42,
    left: 0,
    right: 0,
    backgroundColor: '#CBE5BE',
  },
  rail: {
    position: 'absolute',
    top: 190,
    height: 5,
    left: 0,
    right: 0,
    backgroundColor: '#788497',
  },
  train: {
    position: 'absolute',
    top: TRAIN_TOP,
    left: 0,
    right: 0,
    flexDirection: 'row',
  },
  carriageColumn: {
    flex: 1,
    alignItems: 'center',
  },
  carriage: {
    width: '92%',
    height: CARRIAGE_HEIGHT,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#69788E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  window: {
    width: '76%',
    height: 62,
    borderRadius: 12,
    backgroundColor: C.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyWindow: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#8D93A8',
    backgroundColor: '#F5F7FC',
  },
  carriageLetter: {
    fontSize: 34,
    fontWeight: '800',
    color: C.primary,
  },
  wheels: {
    width: '76%',
    marginTop: -5,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  wheel: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#485568',
    borderWidth: 4,
    borderColor: '#7F8CA0',
  },
  tray: {
    position: 'absolute',
    top: 232,
    bottom: 8,
    left: 8,
    right: 8,
    borderRadius: 18,
    backgroundColor: C.white,
  },
  trayLabel: {
    marginTop: 7,
    textAlign: 'center',
    fontSize: 13,
    color: C.textSecondary,
    fontWeight: '600',
  },
  tile: {
    position: 'absolute',
    top: TILE_TOP,
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#D1C4EA',
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTile: {
    borderColor: C.primary,
    backgroundColor: C.yellow,
  },
  tileText: {
    color: C.primary,
    fontSize: 32,
    fontWeight: '800',
  },
  feedback: {
    color: C.text,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
    textAlign: 'center',
  },
  completedLetters: {
    color: C.primary,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
});
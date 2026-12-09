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
  ['A', 'B', 'C'],
  ['Ç', 'D', 'E'],
  ['F', 'G', 'Ğ'],
  ['H', 'I', 'İ'],
  ['J', 'K', 'L'],
  ['M', 'N', 'O'],
  ['Ö', 'P', 'R'],
  ['S', 'Ş', 'T'],
  ['U', 'Ü', 'V'],
  ['Y', 'Z'],
];

const LETTER_NAMES: Record<string, string> = {
  A: 'a',
  B: 'be',
  C: 'ce',
  Ç: 'çe',
  D: 'de',
  E: 'e',
  F: 'fe',
  G: 'ge',
  Ğ: 'yumuşak ge',
  H: 'he',
  I: 'ı',
  İ: 'i',
  J: 'je',
  K: 'ke',
  L: 'le',
  M: 'me',
  N: 'ne',
  O: 'o',
  Ö: 'ö',
  P: 'pe',
  R: 're',
  S: 'se',
  Ş: 'şe',
  T: 'te',
  U: 'u',
  Ü: 'ü',
  V: 've',
  Y: 'ye',
  Z: 'ze',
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

  const pan = React.useMemo(
    () => PanResponder.create({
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
    }),
    [position]
  );

  return (
    <Animated.View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${LETTER_NAMES[letter]} harfini seç`}
      accessibilityState={{ selected }}
      accessibilityActions={[{ name: 'activate', label: 'Seç' }]}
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

export default function TurkishAlphabetGame() {
  const gameCompletion = useGameCompletion('TR', 'Alphabet');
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
  const showBoard = phase === 'playing' || phase === 'departing';

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    if (alive.current) setPhase(next);
  }, []);

  const stopSpeech = useCallback(() => {
    speechRequest.current += 1;
    return Speech.stop().catch(() => {});
  }, []);

  const loadVoice = useCallback(async () => {
    if (voice.current) return voice.current;

    const voices = await Speech.getAvailableVoicesAsync();

    const turkish = voices.filter((item) =>
      /^tr(?:[-_]|$)/i.test(item.language)
    );

    const preferred = turkish.filter((item) =>
      /^tr[-_]TR$/i.test(item.language)
    );

    const chosen =
      preferred.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      preferred[0] ??
      turkish.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      turkish[0];

    if (alive.current) voice.current = chosen;
    return chosen;
  }, []);

  const say = useCallback(async (text: string) => {
    if (
      !alive.current ||
      !focused.current ||
      !foreground.current ||
      !soundRef.current
    ) {
      return;
    }

    const request = ++speechRequest.current;
    setVoiceMessage('');

    const canSpeak = () =>
      alive.current &&
      focused.current &&
      foreground.current &&
      soundRef.current &&
      request === speechRequest.current;

    function reportError() {
      if (canSpeak()) {
        setVoiceMessage(
          'Ses çalınamadı. Harflere bakarak oynamaya devam edebilirsin.'
        );
      }
    }

    try {
      await Speech.stop();
      if (!canSpeak()) return;

      const selectedVoice = await loadVoice();
      if (!canSpeak()) return;

      if (!selectedVoice) {
        setVoiceMessage(
          'Bu cihazda Türkçe ses bulunamadı. ' +
          'Harflere bakarak oynamaya devam edebilirsin.'
        );
        return;
      }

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
  }, [loadVoice]);

  const pauseIfNeeded = useCallback(() => {
    void stopSpeech();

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
  }, [changePhase, stopSpeech, trainX]);

  useEffect(() => {
    alive.current = true;
    void loadVoice().catch(() => {});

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
      void stopSpeech();
      trainX.stopAnimation();
    };
  }, [loadVoice, stopSpeech, trainX]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      foreground.current = isForeground();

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
    }, [pauseIfNeeded])
  );

  useEffect(() => {
    if (phase !== 'departing') return;

    const finish = () => {
      if (alive.current && phaseRef.current === 'departing') {
        changePhase(
          stationRef.current === STATIONS.length - 1
            ? 'won'
            : 'complete'
        );
      }
    };

    if (reduceMotion) {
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
  }, [phase, boardWidth, reduceMotion, trainX, changePhase]);

  function canPlay() {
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
    setFeedback('Her harfi doğru vagona yerleştir.');
    setVoiceMessage('');
    changePhase('playing');

    void say(
      `İlk harf ${LETTER_NAMES[nextLetters[0]]}. ` +
      'Sırada hangi harf var?'
    );
  }

  function selectLetter(letter: string) {
    const currentLetters = STATIONS[stationRef.current];

    if (
      !canPlay() ||
      placedRef.current.includes(letter) ||
      !currentLetters.slice(1).includes(letter)
    ) {
      return;
    }

    setSelected(letter);
    setFeedback(`${letter} harfinin geleceği vagona dokun.`);
    void say(`${LETTER_NAMES[letter]} harfi.`);
  }

  function placeLetter(letter: string, index: number) {
    const currentLetters = STATIONS[stationRef.current];

    if (
      !canPlay() ||
      index < 0 ||
      index >= currentLetters.length ||
      placedRef.current.includes(letter) ||
      !currentLetters.slice(1).includes(letter)
    ) {
      return;
    }

    if (
      index === 0 ||
      placedRef.current.includes(currentLetters[index])
    ) {
      setFeedback('Bu vagonda zaten bir harf var. Boş bir vagon seç.');
      return;
    }

    if (letter !== currentLetters[index]) {
      setFeedback('Başka bir vagon dene. Alfabe sırasını takip et!');
      void say('Başka bir vagon dene.');
      return;
    }

    const next = [...placedRef.current, letter];
    placedRef.current = next;

    setPlaced(next);
    setSelected(null);
    setDragging(false);

    if (next.length === currentLetters.length - 1) {
      changePhase('departing');
      setFeedback('Herkes trene! Haydi gidelim!');

      void say(
        `${currentLetters.map((item) => LETTER_NAMES[item]).join(', ')}. ` +
        'Herkes trene! Haydi gidelim!'
      );
    } else {
      setFeedback(`Harika! ${letter} harfi doğru yerde.`);
      void say(`Harika! ${LETTER_NAMES[letter]} harfi doğru yerde.`);
    }
  }

  function dropLetter(letter: string, x: number, y: number) {
    if (!canPlay() || boardWidth <= 0) return;

    if (
      x < 0 ||
      x >= boardWidth ||
      y < TRAIN_TOP - 10 ||
      y > TRAIN_TOP + CARRIAGE_HEIGHT + 10
    ) {
      setFeedback('Harfi boş bir vagonun üzerine bırak.');
      return;
    }

    const currentLetters = STATIONS[stationRef.current];
    const index = Math.floor(
      (x / boardWidth) * currentLetters.length
    );

    placeLetter(letter, index);
  }

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    setVoiceMessage('');

    if (next && phaseRef.current === 'playing') {
      const first = STATIONS[stationRef.current][0];
      void say(`İlk harf ${LETTER_NAMES[first]}.`);
    } else {
      void stopSpeech();
    }
  }

  function hearClue() {
    soundRef.current = true;
    setSound(true);

    const first = STATIONS[stationRef.current][0];
    void say(`İlk harf ${LETTER_NAMES[first]}. Sırada hangi harf var?`);
  }

  function openGames() {
    if (gameCompletion.isBusy()) return;
    if (phaseRef.current === 'won') {
      if (!gameCompletion.isSaved()) {
        void gameCompletion.finish(stars, () => openGames());
        return;
      }
    }

    pauseIfNeeded();

    router.replace({
      pathname: '/mary/categories',
      params: {
        language: 'turkish',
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

    pauseIfNeeded();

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
        scrollEnabled={!dragging}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <View style={styles.topBar}>
            <Button title="← Geri" onPress={goBack} secondary />

            <Text style={styles.score}>⭐ {stars}</Text>

            <Button
              title={sound ? 'Ses açık' : 'Ses kapalı'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>Alfabe Treni</Text>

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
              <Text style={styles.heading}>Herkes trene!</Text>

              <Text style={styles.description}>
                Eksik harfleri doğru vagonlara yerleştir.
                Türk alfabesindeki 29 harfle A’dan Z’ye yolculuk yap!
              </Text>

              <Text style={styles.small}>
                On istasyon · Süre sınırı yok
              </Text>

              <Button
                title="Yolculuğa başla →"
                onPress={() => begin(0)}
              />
            </View>
          )}

          {showBoard && (
            <>
              <View style={styles.clue}>
                <Text style={styles.heading}>
                  İstasyon {station + 1} / {STATIONS.length}
                </Text>

                <Text style={styles.description}>
                  İlk harf: {letters[0]}. Sırada hangi harf var?
                </Text>

                <Button
                  title="♪ Dinle"
                  onPress={hearClue}
                  secondary
                />
              </View>

              <View
                style={styles.board}
                onLayout={(event) => {
                  const width = event.nativeEvent.layout.width;

                  if (Math.abs(width - boardWidth) > 1) {
                    setDragging(false);
                    setBoardWidth(width);
                  }
                }}
              >
                <View pointerEvents="none" style={styles.scenery}>
                  <Text style={styles.cloud}>☁️</Text>
                  <Text style={styles.stationSign}>🚉</Text>
                  <Text style={styles.cloud}>☁️</Text>
                </View>

                <View pointerEvents="none" style={styles.ground} />
                <View pointerEvents="none" style={styles.rail} />

                <Animated.View
                  style={[
                    styles.train,
                    { transform: [{ translateX: trainX }] },
                  ]}
                >
                  {letters.map((letter, index) => {
                    const filled = index === 0 || placed.includes(letter);
                    const disabled = filled || phase !== 'playing';

                    return (
                      <View key={letter} style={styles.carriageColumn}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            filled
                              ? `${index + 1}. vagon, ${LETTER_NAMES[letter]} harfi`
                              : `${index + 1}. vagon, boş`
                          }
                          accessibilityState={{ disabled }}
                          disabled={disabled}
                          onPress={() => {
                            if (!canPlay()) return;

                            if (selected) {
                              placeLetter(selected, index);
                            } else {
                              setFeedback('Önce aşağıdan bir harf seç.');
                            }
                          }}
                          style={[
                            styles.carriage,
                            { backgroundColor: CARRIAGE_COLORS[index] },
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

                        <View pointerEvents="none" style={styles.wheels}>
                          <View style={styles.wheel} />
                          <View style={styles.wheel} />
                        </View>
                      </View>
                    );
                  })}
                </Animated.View>

                <View pointerEvents="none" style={styles.tray}>
                  <Text style={styles.trayLabel}>
                    {phase === 'departing'
                      ? '✨ Herkes trene! ✨'
                      : 'Harflerin'}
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
                        onDrop={(x, y) => dropLetter(letter, x, y)}
                        onDragging={setDragging}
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
                    Harfi sürükle veya önce harfe, sonra vagonuna dokun.
                  </Text>

                  <Button
                    title="Duraklat"
                    secondary
                    onPress={pauseIfNeeded}
                  />
                </>
              )}
            </>
          )}

          {phase === 'paused' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚉</Text>

              <Text style={styles.heading}>
                İstasyonda küçük bir mola
              </Text>

              <Button
                title="Devam et →"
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
                    `İlk harf ${LETTER_NAMES[first]}. ` +
                    'Sırada hangi harf var?'
                  );
                }}
              />

              <Button
                title="Baştan başla"
                onPress={() => begin(0)}
                secondary
              />
            </View>
          )}

          {phase === 'complete' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚂 ⭐</Text>
              <Text style={styles.heading}>Trenin hazır!</Text>

              <Text style={styles.completedLetters}>
                {letters.join('   ')}
              </Text>

              <Button
                title="Sonraki istasyon →"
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
                Z harfine ulaştın!
              </Text>

              <Text style={styles.description}>
                On istasyonu tamamladın ve on yıldız kazandın!
              </Text>

              <Button
                title="Tekrar oyna ↻"
                onPress={() => begin(0)}
              />

              <Button
                title="Oyunlara dön"
                onPress={openGames}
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
  screen: { flex: 1, backgroundColor: C.background },
  content: { padding: 16, paddingBottom: 32 },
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
  secondaryButton: { backgroundColor: C.blue },
  secondaryText: { color: C.primary },
  pressed: { opacity: 0.75 },
  card: {
    padding: 22,
    borderRadius: 26,
    gap: 18,
    backgroundColor: C.white,
  },
  hero: { fontSize: 46, textAlign: 'center' },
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
    gap: 8,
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
  cloud: { fontSize: 30 },
  stationSign: { fontSize: 43 },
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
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

type WordId = 'cat' | 'dog' | 'bird' | 'fish' | 'rabbit' | 'rice';

type Word = {
  text: string;
  pinyin: string;
  emoji: string;
};

const WORDS: Record<WordId, Word> = {
  cat: { text: '猫', pinyin: 'māo', emoji: '🐱' },
  dog: { text: '狗', pinyin: 'gǒu', emoji: '🐶' },
  bird: { text: '鸟', pinyin: 'niǎo', emoji: '🐦' },
  fish: { text: '鱼', pinyin: 'yú', emoji: '🐟' },
  rabbit: { text: '兔', pinyin: 'tù', emoji: '🐰' },
  rice: { text: '米', pinyin: 'mǐ', emoji: '🍚' },
};

const STATIONS: WordId[][] = [
  ['cat', 'dog', 'bird'],
  ['fish', 'rabbit', 'rice'],
  ['dog', 'cat', 'fish'],
  ['bird', 'rice', 'rabbit'],
  ['rabbit', 'bird', 'dog'],
  ['rice', 'fish', 'cat'],
  ['cat', 'rabbit', 'rice'],
  ['fish', 'dog', 'bird'],
  ['rice', 'cat', 'rabbit'],
];

const CARRIAGE_COLORS = ['#A5CBEA', '#C2AFE7', '#F2C783'];
const TRAIN_TOP = 82;
const CARRIAGE_HEIGHT = 112;
const TILE_TOP = 278;
const TILE_SIZE = 70;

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

function shuffled(words: WordId[]) {
  const result = [...words];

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
  wordId: WordId;
  centerX: number;
  selected: boolean;
  onSelect: () => void;
  onDrop: (x: number, y: number) => void;
  onDragging: (dragging: boolean) => void;
};

function PinyinTile(props: TileProps) {
  const { wordId, centerX, selected } = props;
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
      accessibilityLabel={`选择“${WORDS[wordId].text}”的拼音`}
      accessibilityState={{ selected }}
      accessibilityActions={[{ name: 'activate', label: '选择' }]}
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
      <Text style={styles.tileText}>{WORDS[wordId].pinyin}</Text>
    </Animated.View>
  );
}

export default function MandarinPinyinGame() {
  const gameCompletion = useGameCompletion('ZH', 'Alphabet');
  const [phase, setPhase] = useState<Phase>('ready');
  const [station, setStation] = useState(0);
  const [choices, setChoices] = useState<WordId[]>([]);
  const [placed, setPlaced] = useState<WordId[]>([]);
  const [selected, setSelected] = useState<WordId | null>(null);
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
  const placedRef = useRef<WordId[]>([]);
  const soundRef = useRef(true);
  const voice = useRef<Speech.Voice | undefined>(undefined);
  const speechRequest = useRef(0);
  const trainX = useRef(new Animated.Value(0)).current;

  const words = STATIONS[station];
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
    const mandarin = voices.filter(isMandarinVoice);

    const preferred = mandarin.filter((item) => {
      const language = item.language.replace(/_/g, '-');
      return /(?:^|-)(CN|Hans)(?:-|$)/i.test(language);
    });

    const chosen =
      preferred.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      preferred[0] ??
      mandarin.find(
        (item) => item.quality === Speech.VoiceQuality.Enhanced
      ) ??
      mandarin[0];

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
          '语音暂时无法播放。你可以看图片和拼音继续游戏。'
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
          '此设备没有可用的普通话语音。你可以看图片和拼音继续游戏。'
        );
        return;
      }

      // Speak Chinese characters so pinyin is pronounced as Mandarin.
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

    const nextWords = STATIONS[nextStation];

    trainX.stopAnimation();
    trainX.setValue(0);
    stationRef.current = nextStation;
    placedRef.current = [];

    setPlaced([]);
    setSelected(null);
    setDragging(false);
    setStation(nextStation);
    setChoices(shuffled(nextWords.slice(1)));
    setFeedback('把拼音放到对应的图片车厢里。');
    setVoiceMessage('');
    changePhase('playing');

    void say(
      `第一节车厢是${WORDS[nextWords[0]].text}。` +
      '请给其他车厢找到正确的拼音。'
    );
  }

  function selectWord(wordId: WordId) {
    if (
      !canPlay() ||
      placedRef.current.includes(wordId) ||
      !STATIONS[stationRef.current].slice(1).includes(wordId)
    ) {
      return;
    }

    setSelected(wordId);
    setFeedback(`找一找，哪节车厢是“${WORDS[wordId].text}”？`);
    void say(WORDS[wordId].text);
  }

  function placeWord(wordId: WordId, index: number) {
    const currentWords = STATIONS[stationRef.current];

    if (
      !canPlay() ||
      index < 0 ||
      index >= currentWords.length ||
      placedRef.current.includes(wordId) ||
      !currentWords.slice(1).includes(wordId)
    ) {
      return;
    }

    if (
      index === 0 ||
      placedRef.current.includes(currentWords[index])
    ) {
      setFeedback('这节车厢已经有拼音了，请选另一节。');
      return;
    }

    if (wordId !== currentWords[index]) {
      setFeedback('再试一次，找一找对应的图片。');
      void say('再试一次，找一找对应的图片。');
      return;
    }

    const next = [...placedRef.current, wordId];
    placedRef.current = next;
    setPlaced(next);
    setSelected(null);
    setDragging(false);

    if (next.length === currentWords.length - 1) {
      changePhase('departing');
      setFeedback('都上车了！出发！');

      void say(
        `${currentWords.map((id) => WORDS[id].text).join('，')}。` +
        '都上车了！出发！'
      );
    } else {
      setFeedback(
        `真棒！${WORDS[wordId].text} · ${WORDS[wordId].pinyin}`
      );
      void say(`真棒！${WORDS[wordId].text}。`);
    }
  }

  function dropWord(wordId: WordId, x: number, y: number) {
    if (!canPlay() || boardWidth <= 0) return;

    if (
      x < 0 ||
      x >= boardWidth ||
      y < TRAIN_TOP - 10 ||
      y > TRAIN_TOP + CARRIAGE_HEIGHT + 10
    ) {
      setFeedback('把拼音放到还没有拼音的车厢里。');
      return;
    }

    const currentWords = STATIONS[stationRef.current];
    const index = Math.floor(
      (x / boardWidth) * currentWords.length
    );

    placeWord(wordId, index);
  }

  function hearStation() {
    soundRef.current = true;
    setSound(true);

    void say(
      STATIONS[stationRef.current]
        .map((id) => WORDS[id].text)
        .join('，')
    );
  }

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    setVoiceMessage('');

    if (next && phaseRef.current === 'playing') {
      void say(
        STATIONS[stationRef.current]
          .map((id) => WORDS[id].text)
          .join('，')
      );
    } else {
      void stopSpeech();
    }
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
            <Button title="← 返回" onPress={goBack} secondary />
            <Text style={styles.score}>⭐ {stars}</Text>
            <Button
              title={sound ? '语音：开' : '语音：关'}
              onPress={toggleSound}
              secondary
            />
          </View>

          <Text style={styles.title}>拼音小火车</Text>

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
              <Text style={styles.hero}>🚂 🐱 🐟</Text>
              <Text style={styles.heading}>一起上车吧！</Text>

              <Text style={styles.description}>
                看图片，听读音，把拼音放到对应的车厢里。
                第一节车厢已经准备好了！
              </Text>

              <Text style={styles.small}>
                九个车站 · 六个词语 · 没有时间限制
              </Text>

              <Button
                title="开始旅行 →"
                onPress={() => begin(0)}
              />
            </View>
          )}

          {showBoard && (
            <>
              <View style={styles.clue}>
                <Text style={styles.heading}>
                  第 {station + 1} / {STATIONS.length} 站
                </Text>

                <Text style={styles.description}>
                  给图片找到对应的拼音。
                </Text>

                <View style={styles.wordGuide}>
                  {words.map((id) => (
                    <View key={id} style={styles.guideItem}>
                      <Text style={styles.guideWord}>
                        {WORDS[id].emoji} {WORDS[id].text}
                      </Text>
                      <Text style={styles.guidePinyin}>
                        {WORDS[id].pinyin}
                      </Text>
                    </View>
                  ))}
                </View>

                <Button
                  title="听一听"
                  onPress={hearStation}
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
                  {words.map((id, index) => {
                    const word = WORDS[id];
                    const filled = index === 0 || placed.includes(id);
                    const disabled = filled || phase !== 'playing';

                    return (
                      <View key={id} style={styles.carriageColumn}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            `第${index + 1}节车厢，${word.text}，` +
                            (filled ? '拼音已放好' : '等待拼音')
                          }
                          accessibilityState={{ disabled }}
                          disabled={disabled}
                          onPress={() => {
                            if (!canPlay()) return;

                            if (selected) {
                              placeWord(selected, index);
                            } else {
                              setFeedback('请先选择下面的一张拼音卡。');
                            }
                          }}
                          style={[
                            styles.carriage,
                            {
                              backgroundColor: CARRIAGE_COLORS[index],
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.window,
                              !filled && styles.emptyWindow,
                            ]}
                          >
                            <Text style={styles.carriagePicture}>
                              {word.emoji}
                            </Text>
                            <Text style={styles.carriageWord}>
                              {word.text}
                            </Text>
                            <Text style={styles.carriagePinyin}>
                              {filled ? word.pinyin : '?'}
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
                      ? '✨ 都上车了！出发！✨'
                      : '你的拼音卡'}
                  </Text>
                </View>

                {phase === 'playing' &&
                  boardWidth > 0 &&
                  choices.map((id, index) => {
                    if (placed.includes(id)) return null;

                    return (
                      <PinyinTile
                        key={`${station}-${id}-${boardWidth}`}
                        wordId={id}
                        centerX={
                          (boardWidth * (index + 1)) /
                          (choices.length + 1)
                        }
                        selected={selected === id}
                        onSelect={() => selectWord(id)}
                        onDrop={(x, y) => dropWord(id, x, y)}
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
                    拖动拼音卡，或先点拼音卡，再点对应的车厢。
                  </Text>

                  <Button
                    title="暂停"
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
              <Text style={styles.heading}>在车站休息一下</Text>

              <Button
                title="继续旅行 →"
                onPress={() => {
                  if (
                    phaseRef.current !== 'paused' ||
                    !focused.current ||
                    !foreground.current
                  ) {
                    return;
                  }

                  changePhase('playing');
                  void say('给图片找到对应的拼音。');
                }}
              />

              <Button
                title="重新开始"
                onPress={() => begin(0)}
                secondary
              />
            </View>
          )}

          {phase === 'complete' && (
            <View style={styles.card}>
              <Text style={styles.hero}>🚂 ⭐</Text>
              <Text style={styles.heading}>这一站完成了！</Text>

              <View style={styles.wordGuide}>
                {words.map((id) => (
                  <View key={id} style={styles.guideItem}>
                    <Text style={styles.guideWord}>
                      {WORDS[id].emoji} {WORDS[id].text}
                    </Text>
                    <Text style={styles.guidePinyin}>
                      {WORDS[id].pinyin}
                    </Text>
                  </View>
                ))}
              </View>

              <Button
                title="下一站 →"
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
              <Text style={styles.heading}>拼音旅行完成了！</Text>

              <Text style={styles.description}>
                你完成了九个车站，获得了九颗星星！
              </Text>

              <Button
                title="再玩一次 ↻"
                onPress={() => begin(0)}
              />

              <Button
                title="返回游戏菜单"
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
    gap: 10,
    borderRadius: 20,
    backgroundColor: C.white,
  },
  wordGuide: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 6,
    flexWrap: 'wrap',
  },
  guideItem: {
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    gap: 4,
  },
  guideWord: {
    fontSize: 17,
    fontWeight: '600',
    color: C.text,
  },
  guidePinyin: {
    fontSize: 17,
    fontWeight: '700',
    color: C.primary,
  },
  board: {
    height: 366,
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
    top: 197,
    height: 42,
    left: 0,
    right: 0,
    backgroundColor: '#CBE5BE',
  },
  rail: {
    position: 'absolute',
    top: 206,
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
    width: '82%',
    height: 92,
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
  carriagePicture: {
    fontSize: 27,
    lineHeight: 33,
  },
  carriageWord: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: C.text,
  },
  carriagePinyin: {
    fontSize: 19,
    lineHeight: 27,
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
    top: 248,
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
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },
  feedback: {
    color: C.text,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
    textAlign: 'center',
  },
});
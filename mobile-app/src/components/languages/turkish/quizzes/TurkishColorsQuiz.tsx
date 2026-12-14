
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';

import { apiRequest } from '@/services/api';
import { completeQuiz } from '@/services/progress';

type Question = {
  prompt: string;
  speechPrompt: string;
  choices: string[];
  answer: string;
  explanation: string;
};

type Level = {
  title: string;
  subtitle: string;
  questions: Question[];
};

type QuizRecord = {
  _id: string;
  title: string;
  category: string;
};

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const LEVELS: Level[] = [
  {
    title: 'Seviye 1',
    subtitle: 'Recognize the colors',
    questions: [
      {
        prompt: 'Which color is Kırmızı? 🔴',
        speechPrompt: 'Kırmızı hangi renk?',
        choices: ['Blue 🔵', 'Red 🔴', 'Yellow 🟡', 'Green 🟢'],
        answer: 'Red 🔴',
        explanation: 'Kırmızı, kırmızı renktir.',
      },
      {
        prompt: 'Which color is Mavi? 🔵',
        speechPrompt: 'Mavi hangi renk?',
        choices: ['Purple 🟣', 'Black ⚫', 'Blue 🔵', 'White ⚪'],
        answer: 'Blue 🔵',
        explanation: 'Mavi, mavi renktir.',
      },
      {
        prompt: 'Which color is Sarı? 🟡',
        speechPrompt: 'Sarı hangi renk?',
        choices: ['Yellow 🟡', 'Red 🔴', 'Green 🟢', 'Orange 🟠'],
        answer: 'Yellow 🟡',
        explanation: 'Sarı, sarı renktir.',
      },
      {
        prompt: 'Which color is Yeşil? 🟢',
        speechPrompt: 'Yeşil hangi renk?',
        choices: ['Pink 🩷', 'Blue 🔵', 'Orange 🟠', 'Green 🟢'],
        answer: 'Green 🟢',
        explanation: 'Yeşil, yeşil renktir.',
      },
      {
        prompt: 'Which color is Turuncu? 🟠',
        speechPrompt: 'Turuncu hangi renk?',
        choices: ['Orange 🟠', 'Yellow 🟡', 'Red 🔴', 'Purple 🟣'],
        answer: 'Orange 🟠',
        explanation: 'Turuncu, turuncu renktir.',
      },
    ],
  },
  {
    title: 'Seviye 2',
    subtitle: 'Match the Turkish word',
    questions: [
      {
        prompt: '🟣 What is “purple” in Turkish?',
        speechPrompt: 'Mor hangisi?',
        choices: ['Pembe', 'Mor', 'Mavi', 'Siyah'],
        answer: 'Mor',
        explanation: 'Mor, mor renktir.',
      },
      {
        prompt: '🩷 What is “pink” in Turkish?',
        speechPrompt: 'Pembe hangisi?',
        choices: ['Beyaz', 'Yeşil', 'Pembe', 'Sarı'],
        answer: 'Pembe',
        explanation: 'Pembe, pembe renktir.',
      },
      {
        prompt: '⚫ What is “black” in Turkish?',
        speechPrompt: 'Siyah hangisi?',
        choices: ['Siyah', 'Mor', 'Kırmızı', 'Beyaz'],
        answer: 'Siyah',
        explanation: 'Siyah, siyah renktir.',
      },
      {
        prompt: '⚪ What is “white” in Turkish?',
        speechPrompt: 'Beyaz hangisi?',
        choices: ['Sarı', 'Pembe', 'Turuncu', 'Beyaz'],
        answer: 'Beyaz',
        explanation: 'Beyaz, beyaz renktir.',
      },
      {
        prompt: '🟤 What is “brown” in Turkish?',
        speechPrompt: 'Kahverengi hangisi?',
        choices: ['Mavi', 'Kahverengi', 'Yeşil', 'Siyah'],
        answer: 'Kahverengi',
        explanation: 'Kahverengi, kahverengi renktir.',
      },
    ],
  },
  {
    title: 'Seviye 3',
    subtitle: 'Color challenge',
    questions: [
      {
        prompt: '🍓 What color is a ripe strawberry?',
        speechPrompt: 'Olgun çilek hangi renktir?',
        choices: ['Kırmızı', 'Mavi', 'Mor', 'Beyaz'],
        answer: 'Kırmızı',
        explanation: 'Olgun çilek kırmızıdır.',
      },
      {
        prompt: '🌞 What color is the sun in this picture?',
        speechPrompt: 'Resimdeki güneş hangi renktir?',
        choices: ['Siyah', 'Sarı', 'Pembe', 'Kahverengi'],
        answer: 'Sarı',
        explanation: 'Resimdeki güneş sarıdır.',
      },
      {
        prompt: '🌿 What color are fresh leaves?',
        speechPrompt: 'Taze yapraklar hangi renktir?',
        choices: ['Turuncu', 'Mor', 'Yeşil', 'Beyaz'],
        answer: 'Yeşil',
        explanation: 'Taze yapraklar yeşildir.',
      },
      {
        prompt: '🥕 What color is a carrot?',
        speechPrompt: 'Havuç hangi renktir?',
        choices: ['Mavi', 'Turuncu', 'Pembe', 'Siyah'],
        answer: 'Turuncu',
        explanation: 'Havuç turuncudur.',
      },
      {
        prompt: '☁️ What color is this cloud?',
        speechPrompt: 'Resimdeki bulut hangi renktir?',
        choices: ['Kahverengi', 'Kırmızı', 'Sarı', 'Beyaz'],
        answer: 'Beyaz',
        explanation: 'Resimdeki bulut beyazdır.',
      },
    ],
  },
];

const PURPLE = '#7956D8';

const TOTAL = LEVELS.reduce(
  (sum, level) => sum + level.questions.length,
  0
);

const TURKISH_LANGUAGE_ID = '6b183363ca12cb526a8d6a64';

export default function TurkishColorsQuiz() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [changingLevel, setChangingLevel] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState('');

  const mountedRef = useRef(true);
  const sequenceRef = useRef(0);
  const mutedRef = useRef(muted);
  const savingRef = useRef(false);
  const savedRef = useRef(false);

  mutedRef.current = muted;

  const level = LEVELS[levelIndex];
  const question = level.questions[questionIndex];

  const completedBefore = LEVELS.slice(0, levelIndex).reduce(
    (sum, item) => sum + item.questions.length,
    0
  );

  const currentNumber = completedBefore + questionIndex + 1;

  const say = useCallback((text: string, onDone?: () => void) => {
    Speech.stop();

    if (mutedRef.current) {
      onDone?.();
      return;
    }

    Speech.speak(text, {
      language: 'tr-TR',
      rate: 0.82,
      pitch: 1.0,
      onDone: () => {
        if (mountedRef.current) onDone?.();
      },
      onStopped: () => {},
      onError: () => {
        if (mountedRef.current) onDone?.();
      },
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      sequenceRef.current += 1;
      Speech.stop();
    };
  }, []);

  // Automatically read each new question.
  useEffect(() => {
    if (finished || changingLevel || selected !== null) return;

    say(question.speechPrompt);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelIndex, questionIndex, finished, changingLevel]);

  // Retrieve the actual Turkish Colors quiz from MongoDB.
  const findQuiz = async (): Promise<QuizRecord> => {
    const response = await apiRequest<unknown>(
      `/quizzes/language/${TURKISH_LANGUAGE_ID}`
    );

    const records = Array.isArray(response)
      ? response
      : response &&
          typeof response === 'object' &&
          'value' in response &&
          Array.isArray(response.value)
        ? response.value
        : [];

    const matches = records.filter(
      (item: any) =>
        item &&
        typeof item.category === 'string' &&
        item.category.toLowerCase() === 'colors'
    );

    if (matches.length !== 1) {
      throw new Error(
        'Turkish Colors Quiz could not be uniquely identified in the backend.'
      );
    }

    const quiz = matches[0];

    if (
      typeof quiz._id !== 'string' ||
      typeof quiz.title !== 'string' ||
      !quiz.title.trim()
    ) {
      throw new Error(
        'Turkish Colors Quiz has incomplete backend details.'
      );
    }

    return quiz as QuizRecord;
  };

  // Save the final score against the signed-in child's account.
  const saveQuizProgress = useCallback(async () => {
    if (savingRef.current || savedRef.current) return;

    savingRef.current = true;
    setSaveStatus('saving');
    setSaveError('');

    try {
      const quiz = await findQuiz();

      await completeQuiz({
        quizId: quiz._id,
        title: quiz.title,
        score,
      });

      savedRef.current = true;

      if (mountedRef.current) {
        setSaveStatus('saved');
      }
    } catch (error) {
      console.error('Turkish Colors Quiz progress error:', error);

      if (mountedRef.current) {
        setSaveStatus('error');

        setSaveError(
          error instanceof Error
            ? error.message
            : 'Your quiz result could not be saved. Please try again.'
        );
      }
    } finally {
      savingRef.current = false;
    }
  }, [score]);

  // Automatically save after all three levels are completed.
  useEffect(() => {
    if (finished) {
      void saveQuizProgress();
    }
  }, [finished, saveQuizProgress]);

  const moveForward = useCallback(() => {
    setSelected(null);

    if (questionIndex + 1 < LEVELS[levelIndex].questions.length) {
      setQuestionIndex((previous) => previous + 1);
    } else if (levelIndex + 1 < LEVELS.length) {
      setChangingLevel(true);
    } else {
      setFinished(true);
    }
  }, [levelIndex, questionIndex]);

  const choose = (choice: string) => {
    if (selected !== null || changingLevel || finished) return;

    setSelected(choice);

    const correct = choice === question.answer;

    if (correct) {
      setScore((previous) => previous + 1);
    }

    const thisSequence = ++sequenceRef.current;

    const feedback = correct
      ? `Aferin! ${question.explanation}`
      : `Güzel deneme. ${question.explanation}`;

    say(feedback, () => {
      if (thisSequence !== sequenceRef.current) return;

      moveForward();
    });
  };

  const replay = () => {
    if (selected !== null || changingLevel || finished) return;

    say(question.speechPrompt);
  };

  const toggleSound = () => {
    if (!muted) {
      Speech.stop();
      setMuted(true);

      // Allow the child to advance if feedback is muted.
      if (selected !== null) {
        sequenceRef.current += 1;
        moveForward();
      }
    } else {
      setMuted(false);

      if (selected === null && !changingLevel && !finished) {
        Speech.speak(question.speechPrompt, {
          language: 'tr-TR',
          rate: 0.82,
          pitch: 1.0,
        });
      }
    }
  };

  const retrySaving = () => {
    if (savingRef.current || savedRef.current) return;

    void saveQuizProgress();
  };

  const restart = () => {
    sequenceRef.current += 1;
    Speech.stop();

    savingRef.current = false;
    savedRef.current = false;

    setLevelIndex(0);
    setQuestionIndex(0);
    setSelected(null);
    setScore(0);
    setChangingLevel(false);
    setFinished(false);
    setSaveStatus('idle');
    setSaveError('');
  };

  const goBack = () => {
    sequenceRef.current += 1;
    Speech.stop();

    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityLabel="Go back"
          onPress={goBack}
          style={styles.circleButton}
        >
          <Ionicons name="arrow-back" size={23} color={PURPLE} />
        </TouchableOpacity>

        <Text style={styles.heading}>Renkler Testi 🇹🇷</Text>

        <TouchableOpacity
          accessibilityLabel={
            muted ? 'Turn sound on' : 'Turn sound off'
          }
          onPress={toggleSound}
          style={styles.circleButton}
        >
          <Ionicons
            name={
              muted
                ? 'volume-mute-outline'
                : 'volume-high-outline'
            }
            size={23}
            color={PURPLE}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {finished ? (
          <View style={styles.centerCard}>
            <Text style={styles.heroEmoji}>🏆</Text>

            <Text style={styles.resultTitle}>Harika iş!</Text>

            <Text style={styles.subtitle}>
              You completed all three levels!
            </Text>

            <Text style={styles.bigScore}>
              {score} / {TOTAL}
            </Text>

            <Text style={styles.subtitle}>
              Correct answers
            </Text>

            <View style={styles.statusCard}>
              {saveStatus === 'saving' && (
                <>
                  <Text style={styles.statusEmoji}>⏳</Text>

                  <Text style={styles.statusTitle}>
                    Saving your progress...
                  </Text>

                  <Text style={styles.statusText}>
                    Please wait a moment!
                  </Text>
                </>
              )}

              {saveStatus === 'saved' && (
                <>
                  <Text style={styles.statusEmoji}>✅</Text>

                  <Text style={styles.successTitle}>
                    Progress saved successfully!
                  </Text>
                </>
              )}

              {saveStatus === 'error' && (
                <>
                  <Text style={styles.statusEmoji}>⚠️</Text>

                  <Text style={styles.errorTitle}>
                    Progress could not be saved.
                  </Text>

                  <Text style={styles.statusText}>
                    {saveError}
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={retrySaving}
                  >
                    <Text style={styles.retryText}>
                      🔄 Try Again
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={restart}
            >
              <Text style={styles.primaryText}>
                Play Again ↻
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={goBack}
            >
              <Text style={styles.secondaryText}>
                Back to Categories
              </Text>
            </TouchableOpacity>
          </View>
        ) : changingLevel ? (
          <View style={styles.centerCard}>
            <Text style={styles.heroEmoji}>🌟</Text>

            <Text style={styles.resultTitle}>
              Seviye {levelIndex + 1} tamam!
            </Text>

            <Text style={styles.subtitle}>
              Great work! Ready for the next level?
            </Text>

            <Text style={styles.scoreLabel}>
              Score: {score} / {completedBefore + level.questions.length}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {
                Speech.stop();

                setLevelIndex((previous) => previous + 1);
                setQuestionIndex(0);
                setSelected(null);
                setChangingLevel(false);
              }}
            >
              <Text style={styles.primaryText}>
                Next Level →
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>
                {level.title} · {level.subtitle}
              </Text>
            </View>

            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                Question {currentNumber} of {TOTAL}
              </Text>

              <Text style={styles.progressText}>
                ⭐ {score} correct
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${((currentNumber - 1) / TOTAL) * 100}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.questionCard}>
              <Text style={styles.questionEmoji}>🎨</Text>

              <Text style={styles.questionText}>
                {question.prompt}
              </Text>

              <TouchableOpacity
                style={styles.speakButton}
                onPress={replay}
                disabled={selected !== null}
              >
                <Ionicons
                  name="volume-high"
                  size={20}
                  color={PURPLE}
                />

                <Text style={styles.speakText}>
                  Hear Turkish
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.chooseLabel}>
              Choose the correct answer:
            </Text>

            <View style={styles.options}>
              {question.choices.map((choice) => {
                const isSelected = selected === choice;

                const isCorrect =
                  selected !== null &&
                  choice === question.answer;

                return (
                  <TouchableOpacity
                    key={choice}
                    disabled={selected !== null}
                    onPress={() => choose(choice)}
                    style={[
                      styles.option,
                      isCorrect && styles.correctOption,
                      isSelected &&
                        !isCorrect &&
                        styles.wrongOption,
                    ]}
                  >
                    <Text style={styles.optionText}>
                      {choice}
                    </Text>

                    {isCorrect && (
                      <Ionicons
                        name="checkmark-circle"
                        size={23}
                        color="#268B59"
                      />
                    )}

                    {isSelected && !isCorrect && (
                      <Ionicons
                        name="close-circle"
                        size={23}
                        color="#DC5A69"
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {selected !== null && (
              <Text style={styles.feedback}>
                {selected === question.answer
                  ? '✅ Aferin! Great job!'
                  : `💜 Nice try! The answer is ${question.answer}.`}
              </Text>
            )}

            <Text style={styles.hint}>
              The next question appears after the Turkish feedback finishes speaking.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8F6FF',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },

  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8E0FA',
  },

  heading: {
    color: '#342650',
    fontSize: 20,
    fontWeight: '800',
  },

  content: {
    paddingHorizontal: 22,
    paddingBottom: 48,
  },

  levelBadge: {
    backgroundColor: '#EDE6FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 15,
    marginTop: 12,
    alignSelf: 'flex-start',
  },

  levelText: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 14,
  },

  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 9,
  },

  progressText: {
    color: '#665B7F',
    fontSize: 13,
    fontWeight: '700',
  },

  progressTrack: {
    backgroundColor: '#E5DEF4',
    borderRadius: 20,
    height: 10,
    overflow: 'hidden',
  },

  progressFill: {
    backgroundColor: '#9B7AF1',
    height: '100%',
    borderRadius: 20,
  },

  questionCard: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingVertical: 28,
    marginTop: 24,
    alignItems: 'center',
    borderRadius: 26,
    borderColor: '#E9E3FA',
    borderWidth: 1,
  },

  questionEmoji: {
    fontSize: 52,
    marginBottom: 12,
  },

  questionText: {
    color: '#342650',
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 32,
  },

  speakButton: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    backgroundColor: '#F0EAFF',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 24,
    marginTop: 24,
  },

  speakText: {
    color: PURPLE,
    fontWeight: '800',
  },

  chooseLabel: {
    fontSize: 15,
    color: '#6E6385',
    fontWeight: '700',
    marginTop: 27,
    marginBottom: 15,
  },

  options: {
    gap: 12,
  },

  option: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7DFF6',
    borderWidth: 2,
    borderRadius: 19,
    minHeight: 66,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 12,
  },

  optionText: {
    color: '#3B2C61',
    fontSize: 24,
    fontWeight: '800',
  },

  correctOption: {
    backgroundColor: '#E3F8EB',
    borderColor: '#79CBA0',
  },

  wrongOption: {
    backgroundColor: '#FFF0F2',
    borderColor: '#EEA0AB',
  },

  feedback: {
    textAlign: 'center',
    marginTop: 20,
    color: '#665096',
    fontWeight: '800',
    fontSize: 17,
  },

  hint: {
    textAlign: 'center',
    color: '#867B9A',
    fontSize: 12,
    marginTop: 24,
    lineHeight: 18,
  },

  centerCard: {
    marginTop: 45,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E3FA',
    padding: 30,
    alignItems: 'center',
  },

  heroEmoji: {
    fontSize: 68,
    marginBottom: 14,
  },

  resultTitle: {
    fontSize: 26,
    color: '#3B2C61',
    fontWeight: '900',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    color: '#756989',
    textAlign: 'center',
    marginTop: 12,
  },

  bigScore: {
    color: PURPLE,
    fontSize: 48,
    fontWeight: '900',
    marginTop: 24,
  },

  scoreLabel: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 20,
    marginTop: 26,
  },

  statusCard: {
    width: '100%',
    backgroundColor: '#F4F0FF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },

  statusEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },

  statusTitle: {
    color: '#342650',
    fontWeight: '800',
    fontSize: 17,
    textAlign: 'center',
  },

  successTitle: {
    color: '#21834A',
    fontWeight: '900',
    fontSize: 17,
    textAlign: 'center',
  },

  errorTitle: {
    color: '#C34242',
    fontWeight: '900',
    fontSize: 17,
    textAlign: 'center',
  },

  statusText: {
    color: '#756989',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },

  retryButton: {
    backgroundColor: '#FCE5E5',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 16,
    marginTop: 16,
  },

  retryText: {
    color: '#B53B3B',
    fontWeight: '800',
    fontSize: 15,
  },

  primaryButton: {
    backgroundColor: PURPLE,
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 18,
    marginTop: 30,
    width: '100%',
    alignItems: 'center',
  },

  primaryText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },

  secondaryButton: {
    paddingVertical: 18,
  },

  secondaryText: {
    color: PURPLE,
    fontWeight: '700',
    fontSize: 15,
  },
});

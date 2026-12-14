
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';

import { apiRequest } from '@/services/api';
import { completeQuiz } from '@/services/progress';

type Question = {
  level: number;
  prompt: string;
  spokenPrompt: string;
  choices: readonly string[];
  correct: string;
  answerHanzi: string;
  answerPinyin: string;
  answerEnglish: string;
  answerEmoji: string;
};

type QuizRecord = {
  _id: string;
  title: string;
  category: string;
};

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const QUESTIONS: readonly Question[] = [
  // LEVEL 1
  { level: 1, prompt: 'Which color is 红色 (hóngsè)?', spokenPrompt: '红色。请选择正确的颜色。', choices: ['🔵 Blue', '🔴 Red', '🟢 Green', '🟡 Yellow'], correct: '🔴 Red', answerHanzi: '红色', answerPinyin: 'hóngsè', answerEnglish: 'Red', answerEmoji: '🔴' },
  { level: 1, prompt: 'Which color is 蓝色 (lánsè)?', spokenPrompt: '蓝色。请选择正确的颜色。', choices: ['⚫ Black', '🟣 Purple', '🔵 Blue', '🟠 Orange'], correct: '🔵 Blue', answerHanzi: '蓝色', answerPinyin: 'lánsè', answerEnglish: 'Blue', answerEmoji: '🔵' },
  { level: 1, prompt: 'Which color is 黄色 (huángsè)?', spokenPrompt: '黄色。请选择正确的颜色。', choices: ['🟡 Yellow', '🟢 Green', '🟤 Brown', '🔴 Red'], correct: '🟡 Yellow', answerHanzi: '黄色', answerPinyin: 'huángsè', answerEnglish: 'Yellow', answerEmoji: '🟡' },
  { level: 1, prompt: 'Which color is 绿色 (lǜsè)?', spokenPrompt: '绿色。请选择正确的颜色。', choices: ['🩷 Pink', '🔵 Blue', '🟠 Orange', '🟢 Green'], correct: '🟢 Green', answerHanzi: '绿色', answerPinyin: 'lǜsè', answerEnglish: 'Green', answerEmoji: '🟢' },
  { level: 1, prompt: 'Which color is 黑色 (hēisè)?', spokenPrompt: '黑色。请选择正确的颜色。', choices: ['⚪ White', '🟡 Yellow', '⚫ Black', '🟣 Purple'], correct: '⚫ Black', answerHanzi: '黑色', answerPinyin: 'hēisè', answerEnglish: 'Black', answerEmoji: '⚫' },

  // LEVEL 2
  { level: 2, prompt: 'Which Chinese word means orange? 🟠', spokenPrompt: '请选择正确的中文颜色名称。', choices: ['粉色', '橙色', '绿色', '紫色'], correct: '橙色', answerHanzi: '橙色', answerPinyin: 'chéngsè', answerEnglish: 'Orange', answerEmoji: '🟠' },
  { level: 2, prompt: 'Which Chinese word means purple? 🟣', spokenPrompt: '请选择正确的中文颜色名称。', choices: ['紫色', '红色', '蓝色', '棕色'], correct: '紫色', answerHanzi: '紫色', answerPinyin: 'zǐsè', answerEnglish: 'Purple', answerEmoji: '🟣' },
  { level: 2, prompt: 'Which Chinese word means pink? 🩷', spokenPrompt: '请选择正确的中文颜色名称。', choices: ['黄色', '白色', '棕色', '粉色'], correct: '粉色', answerHanzi: '粉色', answerPinyin: 'fěnsè', answerEnglish: 'Pink', answerEmoji: '🩷' },
  { level: 2, prompt: 'Which Chinese word means white? ⚪', spokenPrompt: '请选择正确的中文颜色名称。', choices: ['黑色', '粉色', '白色', '蓝色'], correct: '白色', answerHanzi: '白色', answerPinyin: 'báisè', answerEnglish: 'White', answerEmoji: '⚪' },
  { level: 2, prompt: 'Which Chinese word means brown? 🟤', spokenPrompt: '请选择正确的中文颜色名称。', choices: ['橙色', '棕色', '绿色', '红色'], correct: '棕色', answerHanzi: '棕色', answerPinyin: 'zōngsè', answerEnglish: 'Brown', answerEmoji: '🟤' },

  // LEVEL 3
  { level: 3, prompt: '“苹果是红色的。” (Píngguǒ shì hóngsè de.) What color is the apple?', spokenPrompt: '苹果是红色的。', choices: ['Blue 🔵', 'Yellow 🟡', 'Red 🔴', 'Green 🟢'], correct: 'Red 🔴', answerHanzi: '红色', answerPinyin: 'hóngsè', answerEnglish: 'Red', answerEmoji: '🔴' },
  { level: 3, prompt: '“天空是蓝色的。” (Tiānkōng shì lánsè de.) What color is the sky?', spokenPrompt: '天空是蓝色的。', choices: ['Blue 🔵', 'White ⚪', 'Purple 🟣', 'Black ⚫'], correct: 'Blue 🔵', answerHanzi: '蓝色', answerPinyin: 'lánsè', answerEnglish: 'Blue', answerEmoji: '🔵' },
  { level: 3, prompt: '“香蕉是黄色的。” (Xiāngjiāo shì huángsè de.) What color is the banana?', spokenPrompt: '香蕉是黄色的。', choices: ['Pink 🩷', 'Green 🟢', 'Orange 🟠', 'Yellow 🟡'], correct: 'Yellow 🟡', answerHanzi: '黄色', answerPinyin: 'huángsè', answerEnglish: 'Yellow', answerEmoji: '🟡' },
  { level: 3, prompt: '“草是绿色的。” (Cǎo shì lǜsè de.) What color is the grass?', spokenPrompt: '草是绿色的。', choices: ['Brown 🟤', 'Green 🟢', 'Red 🔴', 'Blue 🔵'], correct: 'Green 🟢', answerHanzi: '绿色', answerPinyin: 'lǜsè', answerEnglish: 'Green', answerEmoji: '🟢' },
  { level: 3, prompt: '“雪是白色的。” (Xuě shì báisè de.) What color is the snow?', spokenPrompt: '雪是白色的。', choices: ['Black ⚫', 'Pink 🩷', 'White ⚪', 'Yellow 🟡'], correct: 'White ⚪', answerHanzi: '白色', answerPinyin: 'báisè', answerEnglish: 'White', answerEmoji: '⚪' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

const LEVEL_NAMES = [
  'Recognize colors',
  'Match color words',
  'Understand color sentences',
];

const CHINESE_LANGUAGE_ID = '6b183364ca12cb526a8d6a70';

export default function MandarinColorsQuiz() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState('');

  const runId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const savingRef = useRef(false);
  const savedRef = useRef(false);

  const question = QUESTIONS[index];
  const level = Math.floor(index / 5) + 1;

  const clearNarration = useCallback(() => {
    runId.current += 1;

    if (timer.current) clearTimeout(timer.current);

    timer.current = null;
    void Speech.stop();
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearNarration();
    };
  }, [clearNarration]);

  const speak = useCallback(
    (words: string, onDone?: () => void) => {
      clearNarration();

      const id = runId.current;

      if (!soundOn) {
        if (onDone) {
          timer.current = setTimeout(() => {
            if (runId.current === id) onDone();
          }, 1050);
        }
        return;
      }

      timer.current = setTimeout(() => {
        if (runId.current !== id) return;

        Speech.speak(words, {
          language: 'zh-CN',
          rate: 0.72,
          pitch: 1,
          onDone: () => {
            if (runId.current !== id || !onDone) return;

            timer.current = setTimeout(() => {
              if (runId.current === id) onDone();
            }, 750);
          },
          onError: () => {
            if (runId.current !== id || !onDone) return;

            timer.current = setTimeout(() => {
              if (runId.current === id) onDone();
            }, 1100);
          },
        });
      }, 350);
    },
    [clearNarration, soundOn]
  );

  useEffect(() => {
    if (!finished) speak(question.spokenPrompt);
    return () => clearNarration();
  }, [index, finished, soundOn]);

  // Find the Chinese Colors Quiz registered in MongoDB.
  const findQuiz = async (): Promise<QuizRecord> => {
    const response = await apiRequest<unknown>(
      `/quizzes/language/${CHINESE_LANGUAGE_ID}`
    );

    const records: any[] = Array.isArray(response)
      ? response
      : response &&
          typeof response === 'object' &&
          'value' in response &&
          Array.isArray(response.value)
        ? response.value
        : [];

    const matches = records.filter(
      item =>
        item &&
        typeof item.category === 'string' &&
        item.category.toLowerCase() === 'colors'
    );

    if (matches.length !== 1) {
      throw new Error(
        'Chinese Colors Quiz could not be uniquely identified in the backend.'
      );
    }

    const quiz = matches[0];

    if (
      typeof quiz._id !== 'string' ||
      typeof quiz.title !== 'string' ||
      !quiz.title.trim()
    ) {
      throw new Error(
        'Chinese Colors Quiz has incomplete backend details.'
      );
    }

    return quiz as QuizRecord;
  };

  // Save the final score for the signed-in learner.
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
      console.error('Chinese Colors Quiz progress error:', error);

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

  useEffect(() => {
    if (finished) {
      void saveQuizProgress();
    }
  }, [finished, saveQuizProgress]);

  const nextQuestion = useCallback(() => {
    if (index === QUESTIONS.length - 1) {
      setFinished(true);
    } else {
      setIndex(i => i + 1);
    }

    setSelected(null);
  }, [index]);

  const choose = (answer: string) => {
    if (selected !== null || finished) return;

    setSelected(answer);

    const correct = answer === question.correct;

    if (correct) setScore(s => s + 1);

    speak(
      correct
        ? `太棒了！答对了！${question.answerHanzi}。`
        : `继续加油！正确答案是${question.answerHanzi}。`,
      nextQuestion
    );
  };

  const goBack = () => {
    clearNarration();

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/categories',
        params: {
          language: 'chinese',
          activity: 'quizzes',
        },
      });
    }
  };

  const startAgain = () => {
    if (savingRef.current) return;

    clearNarration();

    savedRef.current = false;

    setScore(0);
    setIndex(0);
    setSelected(null);
    setFinished(false);
    setSaveStatus('idle');
    setSaveError('');
  };

  const toggleSound = () => {
    clearNarration();
    setSoundOn(v => !v);
  };

  const retrySaving = () => {
    if (savingRef.current || savedRef.current) return;
    void saveQuizProgress();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={goBack}
            style={styles.smallButton}
            accessibilityRole="button"
          >
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleSound}
            style={styles.smallButton}
            accessibilityRole="button"
          >
            <Text style={styles.smallButtonText}>
              {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>中文 • MANDARIN CHINESE</Text>

        <Text style={styles.heading}>颜色 Quiz 🎨</Text>

        <Text style={styles.subtitle}>
          Recognize colors, words, and simple Mandarin sentences!
        </Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.emoji}>🏆🎉🌟</Text>

            <Text style={styles.questionTitle}>太棒了！</Text>

            <Text style={styles.result}>
              {score} / {QUESTIONS.length}
            </Text>

            <Text style={styles.helper}>
              You finished all three levels!
            </Text>

            <View style={styles.statusCard}>
              {saveStatus === 'saving' && (
                <>
                  <Text style={styles.statusEmoji}>⏳</Text>
                  <Text style={styles.statusTitle}>
                    Saving your progress...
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
                    accessibilityRole="button"
                  >
                    <Text style={styles.retryText}>
                      🔄 Try Again
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.primaryButton,
                saveStatus === 'saving' && styles.disabledButton,
              ]}
              onPress={startAgain}
              disabled={saveStatus === 'saving'}
              accessibilityRole="button"
            >
              <Text style={styles.primaryText}>🔁 Play Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={goBack}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryText}>
                Back to Categories
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                Question {index + 1} of {QUESTIONS.length}
              </Text>

              <Text style={styles.progressText}>
                ⭐ {score} points
              </Text>
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${((index + 1) / QUESTIONS.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.level}>
              LEVEL {level} · {LEVEL_NAMES[level - 1]}
            </Text>

            <View style={styles.card}>
              <Text style={styles.quizEmoji}>
                {selected === null ? '🎨' : question.answerEmoji}
              </Text>

              <Text style={styles.questionTitle}>
                {question.prompt}
              </Text>

              <TouchableOpacity
                onPress={() => speak(question.spokenPrompt)}
                disabled={selected !== null}
                style={styles.listenButton}
                accessibilityRole="button"
              >
                <Text style={styles.listenText}>
                  🔊 Hear Mandarin
                </Text>
              </TouchableOpacity>

              <View style={styles.answers}>
                {question.choices.map(answer => {
                  const answered = selected !== null;
                  const isCorrect = answer === question.correct;
                  const chosen = selected === answer;

                  const background =
                    answered && isCorrect
                      ? '#DDF5E4'
                      : answered && chosen
                        ? '#FFE3E3'
                        : '#F0E9FF';

                  return (
                    <TouchableOpacity
                      key={answer}
                      onPress={() => choose(answer)}
                      disabled={answered}
                      style={[
                        styles.answer,
                        { backgroundColor: background },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Answer ${answer}`}
                    >
                      <Text style={styles.answerText}>{answer}</Text>

                      {answered && isCorrect && (
                        <Text style={styles.tick}>✓</Text>
                      )}

                      {answered && chosen && !isCorrect && (
                        <Text style={styles.wrongTick}>✕</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selected !== null && (
                <Text style={styles.feedback}>
                  {selected === question.correct
                    ? '🌟 太棒了！'
                    : '💗 Good try!'}
                  {'\n'}
                  {question.answerEmoji} {question.answerHanzi} (
                  {question.answerPinyin}) — {question.answerEnglish}
                </Text>
              )}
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
    marginBottom: 24,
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
    letterSpacing: 2,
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
    marginBottom: 18,
  },
  fill: {
    backgroundColor: '#8C71D9',
    height: '100%',
    borderRadius: 12,
  },
  level: {
    color: PURPLE,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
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
  quizEmoji: {
    fontSize: 66,
    marginBottom: 10,
  },
  emoji: {
    fontSize: 60,
    marginVertical: 20,
  },
  questionTitle: {
    fontSize: 21,
    color: DARK,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 32,
  },
  listenButton: {
    backgroundColor: '#E8F4FF',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 20,
    marginVertical: 20,
  },
  listenText: {
    color: '#3064B0',
    fontWeight: '800',
    fontSize: 16,
  },
  answers: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  answer: {
    width: '47%',
    minHeight: 95,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  answerText: {
    fontSize: 21,
    fontWeight: '900',
    color: PURPLE,
    textAlign: 'center',
  },
  tick: {
    fontSize: 21,
    fontWeight: '900',
    color: '#338957',
  },
  wrongTick: {
    fontSize: 21,
    fontWeight: '900',
    color: '#C34242',
  },
  feedback: {
    marginTop: 20,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    color: PURPLE,
  },
  result: {
    fontSize: 48,
    fontWeight: '900',
    color: PURPLE,
    marginTop: 16,
  },
  helper: {
    color: '#766E8D',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  statusCard: {
    width: '100%',
    backgroundColor: '#F4F0FF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginTop: 18,
  },
  statusEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  statusTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },
  successTitle: {
    color: '#21834A',
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#C34242',
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
  },
  statusText: {
    color: '#756989',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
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
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
    minWidth: 190,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: '#E9DFFB',
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 14,
    minWidth: 190,
  },
  secondaryText: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.5,
  },
});

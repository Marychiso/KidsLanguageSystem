
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Redirect,
  router,
  Stack,
  useFocusEffect,
} from 'expo-router';

import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { LearningColors as C } from '@/constants/learning-theme';
import { useAuth } from '@/context/AuthContext';

import { getMyProgress } from '@/services/progress';
import type { ProgressRecord } from '@/services/progress';

// Animated dashboard character.
function DancingChild() {
  const dance = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    dance.setValue(0);
    if (reduceMotion) return;

    const animation = Animated.loop(
      Animated.timing(dance, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    animation.start();

    return () => {
      animation.stop();
      dance.setValue(0);
    };
  }, [dance, reduceMotion]);

  const sideStep = dance.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, -9, 0, 9, 0],
  });

  const bounce = dance.interpolate({
    inputRange: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
    outputRange: [0, -7, 0, -7, 0, -7, 0, -7, 0],
  });

  const sway = dance.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: ['0deg', '-5deg', '0deg', '5deg', '0deg'],
  });

  const leftWave = dance.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: ['0deg', '45deg', '0deg', '-12deg', '0deg'],
  });

  const rightWave = dance.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: ['0deg', '12deg', '0deg', '-45deg', '0deg'],
  });

  return (
    <View style={styles.adventureCard}>
      <View
        style={styles.stage}
        accessible
        accessibilityLabel="A smiling child dancing"
      >
        <View style={styles.halo} />
        <View style={styles.floorShadow} />

        <Text style={[styles.decoration, styles.starLeft]}>
          {'\u2726'}
        </Text>
        <Text style={[styles.decoration, styles.starRight]}>
          {'\u2728'}
        </Text>
        <Text style={[styles.decoration, styles.noteLeft]}>
          {'\u266A'}
        </Text>
        <Text style={[styles.decoration, styles.noteRight]}>
          {'\u266B'}
        </Text>

        <Animated.View
          style={[
            styles.character,
            {
              transform: [
                { translateX: sideStep },
                { translateY: bounce },
                { rotate: sway },
              ],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.arm,
              styles.leftArm,
              { transform: [{ rotate: leftWave }] },
            ]}
          >
            <Svg width={120} height={120} viewBox="0 0 120 120">
              <Path
                d="M60 60 Q38 72 22 49"
                fill="none"
                stroke="#B9764E"
                strokeWidth={13}
                strokeLinecap="round"
              />
              <Circle cx={22} cy={47} r={9} fill="#C88B60" />
              <Path
                d="M60 60 L46 65"
                stroke="#67B7D1"
                strokeWidth={19}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.arm,
              styles.rightArm,
              { transform: [{ rotate: rightWave }] },
            ]}
          >
            <Svg width={120} height={120} viewBox="0 0 120 120">
              <Path
                d="M60 60 Q82 72 98 49"
                fill="none"
                stroke="#B9764E"
                strokeWidth={13}
                strokeLinecap="round"
              />
              <Circle cx={98} cy={47} r={9} fill="#C88B60" />
              <Path
                d="M60 60 L74 65"
                stroke="#67B7D1"
                strokeWidth={19}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>

          <Svg width={200} height={240} viewBox="0 0 200 240">
            <Path
              d="M87 169 L83 203 M113 169 L119 203"
              stroke="#C88B60"
              strokeWidth={15}
              strokeLinecap="round"
            />
            <Path
              d="M84 201 Q70 198 65 212 Q74 220 92 214 L92 204Z"
              fill="#7554B5"
            />
            <Path
              d="M117 201 Q131 198 139 212 Q128 220 110 214 L110 204Z"
              fill="#7554B5"
            />
            <Path
              d="M67 214 L91 214 M111 214 L137 214"
              stroke="#FFFFFF"
              strokeWidth={4}
              strokeLinecap="round"
            />

            <Path
              d="M75 151 L125 151 L126 180 L106 181 L100 168 L95 181 L74 179Z"
              fill="#544879"
            />

            <Rect
              x={91}
              y={96}
              width={18}
              height={24}
              rx={8}
              fill="#B9764E"
            />
            <Path
              d="M89 110 Q100 119 111 110 L128 119 L123 158 Q100 167 77 158 L72 119Z"
              fill="#83CDE0"
            />
            <Path
              d="M100 125 L104 134 L114 135 L107 142 L109 152 L100 147 L91 152 L93 142 L86 135 L96 134Z"
              fill="#FFF2AE"
            />

            <Circle cx={65} cy={77} r={9} fill="#C88B60" />
            <Circle cx={135} cy={77} r={9} fill="#C88B60" />
            <Ellipse cx={100} cy={73} rx={35} ry={38} fill="#C88B60" />

            <Path
              d="M66 70 Q54 35 81 27 Q106 14 129 35 Q143 49 133 72 L127 52 Q107 58 89 47 Q77 61 66 70Z"
              fill="#352C34"
            />
            <Circle cx={73} cy={39} r={12} fill="#352C34" />
            <Circle cx={88} cy={30} r={13} fill="#352C34" />
            <Circle cx={106} cy={28} r={13} fill="#352C34" />
            <Circle cx={123} cy={37} r={12} fill="#352C34" />

            <Path
              d="M79 70 Q84 66 89 70 M111 70 Q116 66 121 70"
              fill="none"
              stroke="#352C34"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <Ellipse cx={85} cy={78} rx={3} ry={4} fill="#352C34" />
            <Ellipse cx={115} cy={78} rx={3} ry={4} fill="#352C34" />
            <Ellipse cx={76} cy={87} rx={6} ry={3} fill="#E59B88" />
            <Ellipse cx={124} cy={87} rx={6} ry={3} fill="#E59B88" />
            <Path d="M89 90 Q100 108 112 90Z" fill="#723E42" />
            <Path
              d="M93 92 Q100 97 108 92"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={3}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>

      <Text style={styles.adventureTitle}>
        Ready for today's adventure?
      </Text>
      <Text style={styles.adventureSubtitle}>
        A little practice. A whole lot of discovery.
      </Text>
    </View>
  );
}

// Dashboard instructions.
const learningSteps = [
  {
    number: '1',
    emoji: '\u{1F30D}',
    title: 'Pick a Language',
    description: 'Choose a language you want to explore.',
    color: C.blue,
  },
  {
    number: '2',
    emoji: '\u{1F3AF}',
    title: 'Start Your Adventure',
    description: 'Enjoy lessons, quizzes, stories and games.',
    color: C.pink,
  },
  {
    number: '3',
    emoji: '\u{1F3C6}',
    title: 'Become a Superstar',
    description: 'Learn new things and collect rewards!',
    color: C.yellow,
  },
];

// Reusable progress statistic card.
function ProgressStat({
  emoji,
  label,
  value,
  color,
}: {
  emoji: string;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: color }]}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function Dashboard() {
  const { user, status, error, signOut, refreshSession } = useAuth();

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const actionInProgress = useRef(false);

  // Real learner progress.
  const [progressRecords, setProgressRecords] = useState<ProgressRecord[]>([]);
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressError, setProgressError] = useState('');
  const [progressRefreshKey, setProgressRefreshKey] = useState(0);

  const userId = user?._id;

  // Reload whenever the dashboard becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadProgress() {
        if (!userId) {
          setProgressLoading(false);
          return;
        }

        setProgressLoading(true);
        setProgressError('');

        try {
          const records = await getMyProgress();

          if (active) {
            setProgressRecords(records);
          }
        } catch (caught) {
          if (active) {
            setProgressError(
              caught instanceof Error
                ? caught.message
                : 'Unable to load your learning progress.'
            );
          }
        } finally {
          if (active) {
            setProgressLoading(false);
          }
        }
      }

      void loadProgress();

      return () => {
        active = false;
      };
    }, [userId, progressRefreshKey])
  );

  async function handleLogout() {
    if (actionInProgress.current) return;

    actionInProgress.current = true;
    setBusy(true);
    setActionError('');

    try {
      await signOut();
      router.replace('/cindy/login');
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : 'Unable to log out. Please try again.'
      );
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  async function handleRetry() {
    if (actionInProgress.current) return;

    actionInProgress.current = true;
    setBusy(true);
    setActionError('');

    try {
      await refreshSession();
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : 'Unable to check your session.'
      );
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/cindy/welcome');
    }
  }

  // Count completed activities only.
  const completedRecords = progressRecords.filter(
    (record) => record.completed
  );

  const lessonCount = completedRecords.filter(
    (record) => record.contentType === 'lesson'
  ).length;

  const quizCount = completedRecords.filter(
    (record) => record.contentType === 'quiz'
  ).length;

  const storyCount = completedRecords.filter(
    (record) => record.contentType === 'story'
  ).length;

  const gameCount = completedRecords.filter(
    (record) => record.contentType === 'game'
  ).length;

  const totalActivities = completedRecords.length;

  // Achievements are calculated from real saved progress.
  const achievements = [
    {
      id: 'first-steps',
      emoji: '🌱',
      title: 'First Steps',
      description: 'Complete your first learning activity.',
      earned: totalActivities >= 1,
    },
    {
      id: 'lesson-learner',
      emoji: '📚',
      title: 'Lesson Learner',
      description: 'Complete five lessons.',
      earned: lessonCount >= 5,
    },
    {
      id: 'quiz-star',
      emoji: '⭐',
      title: 'Quiz Superstar',
      description: 'Complete five quizzes.',
      earned: quizCount >= 5,
    },
    {
      id: 'story-explorer',
      emoji: '📖',
      title: 'Story Explorer',
      description: 'Complete your first story.',
      earned: storyCount >= 1,
    },
    {
      id: 'game-champion',
      emoji: '🎮',
      title: 'Game Champion',
      description: 'Complete your first game.',
      earned: gameCount >= 1,
    },
    {
      id: 'learning-champion',
      emoji: '🏆',
      title: 'Learning Champion',
      description: 'Complete ten learning activities.',
      earned: totalActivities >= 10,
    },
  ];

  const earnedBadges = achievements.filter(
    (badge) => badge.earned
  ).length;

  if (status === 'loading') {
    return (
      <SafeAreaView style={styles.centered}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.statusText}>
          Checking your session...
        </Text>
      </SafeAreaView>
    );
  }

  if (status === 'signedOut') {
    return <Redirect href="/cindy/login" />;
  }

  if (status === 'error' || !user) {
    return (
      <SafeAreaView style={styles.centered}>
        <Stack.Screen options={{ headerShown: false }} />

        <Text style={styles.cardTitle}>
          We could not check your session
        </Text>

        <Text accessibilityLiveRegion="polite" style={styles.statusText}>
          {actionError || error || 'Please try again.'}
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void handleRetry()}
          style={[styles.retryButton, busy && styles.disabled]}
        >
          <Text style={styles.languageButtonText}>
            {busy ? 'Please wait...' : 'Try again'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void handleLogout()}
          style={[styles.logoutButton, busy && styles.disabled]}
        >
          <Text style={styles.navigationText}>Log out</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.page}>
          {/* Navigation */}
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              disabled={busy}
              onPress={handleBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.navigationText}>
                {'\u2190'} Back
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open my profile and settings"
              accessibilityHint="Opens your account details, with a link to settings"
              disabled={busy}
              onPress={() => router.push('/cindy/profile')}
              style={({ pressed }) => [
                styles.profileButton,
                pressed && styles.pressed,
                busy && styles.disabled,
              ]}
            >
              <Svg width={26} height={26} viewBox="0 0 24 24" accessible={false}>
                <Circle
                  cx={12}
                  cy={8}
                  r={4}
                  fill="none"
                  stroke={C.primary}
                  strokeWidth={2}
                />
                <Path
                  d="M4 21v-2a8 8 0 0 1 16 0v2"
                  fill="none"
                  stroke={C.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>
            </Pressable>
          </View>

          {!!actionError && (
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {actionError}
            </Text>
          )}

          {/* Welcome */}
          <View style={styles.header}>
            <Text style={styles.eyebrow}>
              YOUR LEARNING ADVENTURE
            </Text>

            <Text style={styles.greeting}>
              Hey, {user.username}!
            </Text>

            <Text style={styles.subtitle}>
              Ready to discover something amazing today?
            </Text>
          </View>

          <DancingChild />

          {/* Language selection */}
          <View style={styles.languageCard}>
            <Text style={styles.languageEmoji}>
              {'\u{1F30D}'}
            </Text>

            <Text style={styles.languageTitle}>
              Where Shall We Explore?
            </Text>

            <Text style={styles.languageDescription}>
              Every language is a new adventure. Choose one and let's begin!
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose your language"
              disabled={busy}
              onPress={() => router.push('/mary/language-selection')}
              style={({ pressed }) => [
                styles.languageButton,
                pressed && styles.pressed,
                busy && styles.disabled,
              ]}
            >
              <Text style={styles.languageButtonText}>
                Choose Your Language {'\u2192'}
              </Text>
            </Pressable>
          </View>

          {/* Learning instructions */}
          <Text style={styles.sectionTitle}>
            How to Start Your Adventure
          </Text>

          <View style={styles.stepsContainer}>
            {learningSteps.map((step) => (
              <View
                key={step.number}
                style={[
                  styles.stepCard,
                  { backgroundColor: step.color },
                ]}
              >
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>
                    {step.number}
                  </Text>
                </View>

                <Text style={styles.stepEmoji}>
                  {step.emoji}
                </Text>

                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>
                    {step.title}
                  </Text>

                  <Text style={styles.stepDescription}>
                    {step.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* REAL LEARNING PROGRESS */}
          <View style={styles.progressHeading}>
            <View style={styles.progressHeadingText}>
              <Text style={styles.sectionTitle}>
                My Learning Progress
              </Text>

              <Text style={styles.progressSubtitle}>
                Look how far you've come!
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh learning progress"
              disabled={progressLoading}
              onPress={() =>
                setProgressRefreshKey((current) => current + 1)
              }
              style={[
                styles.refreshButton,
                progressLoading && styles.disabled,
              ]}
            >
              <Text style={styles.refreshText}>
                {'\u21BB'} Refresh
              </Text>
            </Pressable>
          </View>

          <View style={styles.progressCard}>
            {progressLoading && (
              <View style={styles.progressLoading}>
                <ActivityIndicator color={C.primary} size="large" />
                <Text style={styles.progressSubtitle}>
                  Loading your progress...
                </Text>
              </View>
            )}

            {!!progressError && (
              <View style={styles.progressError}>
                <Text style={styles.progressErrorText}>
                  {progressError}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    setProgressRefreshKey((current) => current + 1)
                  }
                  style={styles.progressRetryButton}
                >
                  <Text style={styles.progressRetryText}>
                    Try Again
                  </Text>
                </Pressable>
              </View>
            )}

            {!progressLoading && !progressError && (
              <>
                <View style={styles.totalActivities}>
                  <Text style={styles.totalEmoji}>🌟</Text>

                  <View style={styles.totalTextContainer}>
                    <Text style={styles.totalNumber}>
                      {totalActivities}
                    </Text>

                    <Text style={styles.totalLabel}>
                      Activities completed
                    </Text>
                  </View>
                </View>

                <View style={styles.statsGrid}>
                  <ProgressStat
                    emoji="📚"
                    label="Lessons"
                    value={lessonCount}
                    color={C.blue}
                  />

                  <ProgressStat
                    emoji="🧠"
                    label="Quizzes"
                    value={quizCount}
                    color="#E9E1FF"
                  />

                  <ProgressStat
                    emoji="🎮"
                    label="Games"
                    value={gameCount}
                    color={C.yellow}
                  />

                  <ProgressStat
                    emoji="📖"
                    label="Stories"
                    value={storyCount}
                    color={C.green}
                  />
                </View>

                {totalActivities === 0 && (
                  <Text style={styles.emptyProgressText}>
                    Your learning adventure is just beginning!
                    Complete a lesson, quiz, story or game and
                    your achievements will appear here.
                  </Text>
                )}
              </>
            )}
          </View>

          {/* ACHIEVEMENTS */}
          <View style={styles.badgesHeading}>
            <View>
              <Text style={styles.sectionTitle}>
                My Superstar Rewards ⭐
              </Text>

              <Text style={styles.progressSubtitle}>
                {earnedBadges} of {achievements.length} badges earned
              </Text>
            </View>
          </View>

          <View style={styles.rewardsCard}>
            {achievements.map((badge) => (
              <View
                key={badge.id}
                style={[
                  styles.badgeItem,
                  !badge.earned && styles.lockedBadge,
                ]}
              >
                <View style={styles.badgeIconContainer}>
                  <Text style={styles.badgeEmoji}>
                    {badge.emoji}
                  </Text>
                </View>

                <View style={styles.badgeCopy}>
                  <Text style={styles.badgeTitle}>
                    {badge.title}
                  </Text>

                  <Text style={styles.badgeDescription}>
                    {badge.description}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgeStatus,
                    badge.earned
                      ? styles.badgeEarned
                      : styles.badgeLocked,
                  ]}
                >
                  <Text style={styles.badgeStatusText}>
                    {badge.earned ? 'Earned' : 'Locked'}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Motivation */}
          <View style={styles.motivationCard}>
            <Text style={styles.rewardsEmoji}>
              {'\u{1F308}\u2728'}
            </Text>

            <Text style={styles.cardTitle}>
              Little Steps, Big Adventures!
            </Text>

            <Text style={styles.cardDescription}>
              Learning something new every day makes you a superstar!
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 50,
  },

  page: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },

  centered: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  statusText: {
    color: C.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginVertical: 18,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 26,
  },

  backButton: {
    backgroundColor: C.blue,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
    minHeight: 48,
    justifyContent: 'center',
  },

  profileButton: {
    backgroundColor: C.blue,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoutButton: {
    backgroundColor: C.pink,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
    minHeight: 48,
    justifyContent: 'center',
  },

  navigationText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
  },

  retryButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 18,
    minHeight: 48,
    marginBottom: 14,
  },

  errorText: {
    color: C.text,
    backgroundColor: C.pink,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },

  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },

  disabled: {
    opacity: 0.6,
  },

  header: {
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },

  eyebrow: {
    color: C.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textAlign: 'center',
    marginBottom: 10,
  },

  greeting: {
    fontSize: 32,
    fontWeight: '800',
    color: C.text,
    lineHeight: 42,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    color: C.textSecondary,
    marginTop: 8,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 330,
  },

  adventureCard: {
    backgroundColor: '#F0EAFB',
    borderRadius: 30,
    paddingHorizontal: 16,
    paddingBottom: 16,
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
  },

  stage: {
    width: 280,
    maxWidth: '100%',
    height: 245,
    alignItems: 'center',
    justifyContent: 'center',
  },

  halo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#E2D6F6',
    top: 24,
  },

  floorShadow: {
    position: 'absolute',
    bottom: 14,
    width: 110,
    height: 14,
    borderRadius: 55,
    backgroundColor: '#D5C7EA',
  },

  character: {
    width: 200,
    height: 240,
  },

  arm: {
    position: 'absolute',
    width: 120,
    height: 120,
    top: 60,
  },

  leftArm: {
    left: 16,
  },

  rightArm: {
    left: 64,
  },

  decoration: {
    position: 'absolute',
    fontWeight: '800',
  },

  starLeft: {
    left: 14,
    top: 32,
    fontSize: 27,
    color: C.primary,
  },

  starRight: {
    right: 12,
    top: 44,
    fontSize: 25,
    color: '#B98520',
  },

  noteLeft: {
    left: 12,
    top: 145,
    fontSize: 27,
    color: '#5495AF',
  },

  noteRight: {
    right: 10,
    top: 153,
    fontSize: 28,
    color: C.primary,
  },

  adventureTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  adventureSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 7,
  },

  languageCard: {
    backgroundColor: C.green,
    borderRadius: 28,
    padding: 23,
    alignItems: 'center',
    marginBottom: 27,
  },

  languageEmoji: {
    fontSize: 48,
    marginBottom: 9,
  },

  languageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  languageDescription: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 9,
    marginBottom: 18,
  },

  languageButton: {
    backgroundColor: C.primary,
    borderRadius: 20,
    width: '100%',
    minHeight: 55,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },

  languageButtonText: {
    color: C.white,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: C.text,
    marginBottom: 15,
  },

  stepsContainer: {
    marginBottom: 20,
  },

  stepCard: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  stepNumberText: {
    color: C.primary,
    fontSize: 16,
    fontWeight: '800',
  },

  stepEmoji: {
    fontSize: 31,
    marginRight: 12,
  },

  stepContent: {
    flex: 1,
  },

  stepTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
    marginBottom: 4,
  },

  stepDescription: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
  },

  // Progress section.
  progressHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
    gap: 10,
  },

  progressHeadingText: {
    flex: 1,
  },

  progressSubtitle: {
    fontSize: 13,
    color: C.textSecondary,
    marginTop: -8,
    marginBottom: 12,
  },

  refreshButton: {
    backgroundColor: C.blue,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 12,
  },

  refreshText: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  progressCard: {
    backgroundColor: '#F0EAFB',
    borderRadius: 27,
    padding: 18,
    marginBottom: 27,
  },

  progressLoading: {
    alignItems: 'center',
    paddingVertical: 25,
  },

  progressError: {
    alignItems: 'center',
    padding: 12,
  },

  progressErrorText: {
    color: C.text,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 14,
  },

  progressRetryButton: {
    backgroundColor: C.primary,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 15,
  },

  progressRetryText: {
    color: C.white,
    fontWeight: '800',
  },

  totalActivities: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  totalEmoji: {
    fontSize: 43,
    marginRight: 15,
  },

  totalTextContainer: {
    flex: 1,
  },

  totalNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: C.primary,
  },

  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: C.textSecondary,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statCard: {
    width: '48%',
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 19,
    padding: 14,
    minHeight: 125,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statEmoji: {
    fontSize: 27,
    marginBottom: 5,
  },

  statValue: {
    fontSize: 27,
    fontWeight: '900',
    color: C.text,
  },

  statLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
    marginTop: 3,
  },

  emptyProgressText: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 17,
    paddingHorizontal: 8,
  },

  // Achievement section.
  badgesHeading: {
    marginBottom: 12,
  },

  rewardsCard: {
    backgroundColor: C.yellow,
    borderRadius: 27,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },

  badgeItem: {
    backgroundColor: C.white,
    borderRadius: 17,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  lockedBadge: {
    opacity: 0.58,
  },

  badgeIconContainer: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: '#F0EAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  badgeEmoji: {
    fontSize: 25,
  },

  badgeCopy: {
    flex: 1,
  },

  badgeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: C.text,
  },

  badgeDescription: {
    fontSize: 11,
    color: C.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },

  badgeStatus: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  badgeEarned: {
    backgroundColor: '#DDF3E5',
  },

  badgeLocked: {
    backgroundColor: '#EEEEEE',
  },

  badgeStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: C.text,
  },

  motivationCard: {
    backgroundColor: C.pink,
    borderRadius: 25,
    padding: 22,
    alignItems: 'center',
  },

  rewardsEmoji: {
    fontSize: 38,
    marginBottom: 12,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  cardDescription: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 17,
  },
});

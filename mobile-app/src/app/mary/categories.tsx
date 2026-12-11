import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Stack,
  router,
  useLocalSearchParams,
  type Href,
} from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LearningColors as C } from '@/constants/learning-theme';
import {
  getStories,
  type MobileStory,
  type StoryCategory,
  type StoryLanguage,
} from '@/services/stories';

type CategoryId = StoryCategory;
type LanguageId = StoryLanguage;
type ActivityId = 'lessons' | 'quizzes' | 'stories' | 'games';

type Translation = {
  activities: Record<ActivityId, string>;
  greeting: string;
  question: string;
  sectionTitle: string;
  back: string;
  explore: string;
  categories: Record<CategoryId, { title: string; description: string }>;
  encouragementTitle: string;
  encouragementText: string;
};

const translations: Record<LanguageId, Translation> = {
  english: {
    activities: {
      lessons: 'Lessons',
      quizzes: 'Quizzes',
      stories: 'Stories',
      games: 'Games',
    },
    greeting: 'Hello, Little Explorer!',
    question: 'What would you like to explore today?',
    sectionTitle: 'Choose Your Favorite Topic!',
    back: 'Go Back',
    explore: 'Explore',
    categories: {
      alphabet: { title: 'Alphabet', description: 'Learn your ABCs!' },
      animals: { title: 'Animals', description: 'Meet animal friends!' },
      colors: { title: 'Colors', description: 'Explore the rainbow!' },
      fruits: { title: 'Fruits', description: 'Discover yummy fruits!' },
      shapes: { title: 'Shapes', description: 'Discover amazing shapes!' },
    },
    encouragementTitle: "You're Doing Amazing!",
    encouragementText:
      'Every new thing you learn makes you a language superstar!',
  },
  french: {
    activities: {
      lessons: 'Leçons',
      quizzes: 'Quiz',
      stories: 'Histoires',
      games: 'Jeux',
    },
    greeting: 'Bonjour, petit explorateur !',
    question: "Qu'aimerais-tu découvrir aujourd'hui ?",
    sectionTitle: 'Choisis ton sujet préféré !',
    back: 'Retour',
    explore: 'Explorer',
    categories: {
      alphabet: { title: 'Alphabet', description: "Apprends l'alphabet !" },
      animals: { title: 'Animaux', description: 'Découvre les animaux !' },
      colors: { title: 'Couleurs', description: 'Explore les couleurs !' },
      fruits: { title: 'Fruits', description: 'Découvre les fruits !' },
      shapes: { title: 'Formes', description: 'Découvre les formes !' },
    },
    encouragementTitle: 'Bravo, petite star !',
    encouragementText:
      'Chaque jour, tu apprends quelque chose de nouveau !',
  },
  turkish: {
    activities: {
      lessons: 'Dersler',
      quizzes: 'Testler',
      stories: 'Hikâyeler',
      games: 'Oyunlar',
    },
    greeting: 'Merhaba, küçük kâşif!',
    question: 'Bugün ne keşfetmek istersin?',
    sectionTitle: 'En sevdiğin konuyu seç!',
    back: 'Geri Dön',
    explore: 'Keşfet',
    categories: {
      alphabet: { title: 'Alfabe', description: 'Alfabeyi öğren!' },
      animals: { title: 'Hayvanlar', description: 'Hayvan dostlarını tanı!' },
      colors: { title: 'Renkler', description: 'Renkleri keşfet!' },
      fruits: { title: 'Meyveler', description: 'Lezzetli meyveleri tanı!' },
      shapes: { title: 'Şekiller', description: 'Harika şekilleri öğren!' },
    },
    encouragementTitle: 'Harika gidiyorsun!',
    encouragementText: 'Öğrendiğin her yeni şey seni daha da geliştirir!',
  },
  spanish: {
    activities: {
      lessons: 'Lecciones',
      quizzes: 'Cuestionarios',
      stories: 'Cuentos',
      games: 'Juegos',
    },
    greeting: '¡Hola, pequeño explorador!',
    question: '¿Qué te gustaría explorar hoy?',
    sectionTitle: '¡Elige tu tema favorito!',
    back: 'Volver',
    explore: 'Explorar',
    categories: {
      alphabet: { title: 'Alfabeto', description: '¡Aprende el alfabeto!' },
      animals: { title: 'Animales', description: '¡Conoce a los animales!' },
      colors: { title: 'Colores', description: '¡Explora los colores!' },
      fruits: { title: 'Frutas', description: '¡Descubre frutas deliciosas!' },
      shapes: { title: 'Formas', description: '¡Descubre las formas!' },
    },
    encouragementTitle: '¡Lo estás haciendo genial!',
    encouragementText:
      '¡Cada cosa nueva que aprendes te convierte en una estrella!',
  },
  chinese: {
    activities: {
      lessons: '课程',
      quizzes: '测验',
      stories: '故事',
      games: '游戏',
    },
    greeting: '你好，小小探险家！',
    question: '今天你想探索什么？',
    sectionTitle: '选择你最喜欢的主题！',
    back: '返回',
    explore: '探索',
    categories: {
      alphabet: { title: '拼音', description: '学习拼音和声调！' },
      animals: { title: '动物', description: '认识动物朋友！' },
      colors: { title: '颜色', description: '探索美丽的颜色！' },
      fruits: { title: '水果', description: '认识美味的水果！' },
      shapes: { title: '形状', description: '学习有趣的形状！' },
    },
    encouragementTitle: '你真棒！',
    encouragementText: '每天学习一点新知识，你就会越来越厉害！',
  },
  russian: {
    activities: {
      lessons: 'Уроки',
      quizzes: 'Викторины',
      stories: 'Истории',
      games: 'Игры',
    },
    greeting: 'Привет, маленький исследователь!',
    question: 'Что ты хочешь изучить сегодня?',
    sectionTitle: 'Выбери любимую тему!',
    back: 'Назад',
    explore: 'Открыть',
    categories: {
      alphabet: { title: 'Алфавит', description: 'Учим русские буквы!' },
      animals: { title: 'Животные', description: 'Знакомимся с животными!' },
      colors: { title: 'Цвета', description: 'Изучаем цвета!' },
      fruits: { title: 'Фрукты', description: 'Учим названия фруктов!' },
      shapes: { title: 'Фигуры', description: 'Знакомимся с фигурами!' },
    },
    encouragementTitle: 'Молодец!',
    encouragementText: 'Каждое новое слово — маленькая победа!',
  },
};

const categories: {
  id: CategoryId;
  emoji: string;
  color: string;
  englishName: string;
}[] = [
  { id: 'alphabet', emoji: '🔤', color: C.pink, englishName: 'Alphabet' },
  { id: 'animals', emoji: '🦁', color: C.green, englishName: 'Animals' },
  { id: 'colors', emoji: '🎨', color: C.blue, englishName: 'Colors' },
  { id: 'fruits', emoji: '🍎', color: C.yellow, englishName: 'Fruits' },
  { id: 'shapes', emoji: '🔺', color: '#E8DFFF', englishName: 'Shapes' },
];

const gameNames: Record<CategoryId, string> = {
  alphabet: 'alphabet',
  animals: 'animal',
  colors: 'colors',
  fruits: 'fruit',
  shapes: 'shapes',
};

const languageNames: Record<LanguageId, string> = {
  english: 'English',
  french: 'French',
  turkish: 'Turkish',
  spanish: 'Spanish',
  chinese: 'Chinese',
  russian: 'Russian',
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function isLanguage(value: string): value is LanguageId {
  return Object.prototype.hasOwnProperty.call(translations, value);
}

function isActivity(value: string): value is ActivityId {
  return (
    value === 'lessons' ||
    value === 'quizzes' ||
    value === 'stories' ||
    value === 'games'
  );
}

type StoryState = {
  language: LanguageId;
  status: 'loading' | 'ready' | 'error';
  items: MobileStory[];
  message: string;
};

export default function CategoriesScreen() {
  const params = useLocalSearchParams<{
    language?: string | string[];
    activity?: string | string[];
  }>();

  const requestedLanguage = (
    firstParam(params.language) ?? 'english'
  ).trim().toLowerCase();

  const requestedActivity = (
    firstParam(params.activity) ?? 'lessons'
  ).trim().toLowerCase();

  const languageId: LanguageId = isLanguage(requestedLanguage)
    ? requestedLanguage
    : 'english';

  const activity: ActivityId = isActivity(requestedActivity)
    ? requestedActivity
    : 'lessons';

  const t = translations[languageId];
  const isStories = activity === 'stories';

  const [retry, setRetry] = useState(0);
  const [storyState, setStoryState] = useState<StoryState>({
    language: languageId,
    status: 'loading',
    items: [],
    message: '',
  });

  const [selection, setSelection] = useState<{
    language: LanguageId;
    category: CategoryId;
  } | null>(null);

  useEffect(() => {
    setSelection(null);
    if (!isStories) return;

    let active = true;

    setStoryState({
      language: languageId,
      status: 'loading',
      items: [],
      message: '',
    });

    getStories(languageId)
      .then((items) => {
        if (!active) return;

        setStoryState({
          language: languageId,
          status: 'ready',
          items,
          message: '',
        });
      })
      .catch((error: unknown) => {
        if (!active) return;

        setStoryState({
          language: languageId,
          status: 'error',
          items: [],
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load stories. Please try again.',
        });
      });

    return () => {
      active = false;
    };
  }, [isStories, languageId, retry]);

  const currentState =
    storyState.language === languageId ? storyState : null;

  const storiesReady = currentState?.status === 'ready';
  const storiesLoading = !currentState || currentState.status === 'loading';
  const stories = currentState?.status === 'ready' ? currentState.items : [];

  const showStoryStatus =
    isStories &&
    (storiesLoading ||
      currentState?.status === 'error' ||
      (storiesReady && stories.length === 0));

  const selectedStories =
    selection?.language === languageId
      ? stories.filter((story) => story.category === selection.category)
      : [];

  function handleBack() {
    if (selection) {
      setSelection(null);
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/learning',
        params: { language: languageId },
      });
    }
  }

  function openStory(story: MobileStory) {
    router.push({
      pathname: story.route,
      params: {
        storyId: story.id,
        language: story.language,
        category: story.category,
        activity: 'stories',
      },
    });
  }

  function handleCategoryPress(categoryId: CategoryId) {
    if (isStories) {
      if (!storiesReady) return;

      const matches = stories.filter(
        (story) => story.category === categoryId
      );

      if (matches.length === 1) {
        openStory(matches[0]);
      } else if (matches.length > 1) {
        setSelection({ language: languageId, category: categoryId });
      }

      return;
    }

    if (activity === 'games') {
      const prefix = languageId === 'english' ? '' : `${languageId}-`;

      router.push({
        pathname: `/cindy/${prefix}${gameNames[categoryId]}-game`,
        params: {
          language: languageId,
          category: categoryId,
          activity: 'games',
        },
      } as Href);
      return;
    }

    if (languageId === 'english') {
      router.push({
        pathname: activity === 'lessons' ? '/mary/lesson' : '/mary/quiz',
        params: {
          language: languageId,
          category: categoryId,
        },
      });
      return;
    }

    const suffix = activity === 'quizzes' ? '-quiz' : '';

    router.push(
      `/mary/${languageId}-${categoryId}${suffix}` as Href
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.back}
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.backText}>← {t.back}</Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.headerEmoji}>🌈 📚 ✨</Text>
          <Text style={styles.greeting}>{t.greeting}</Text>
          <Text style={styles.headerTitle}>{t.activities[activity]}</Text>
          <Text style={styles.headerSubtitle}>{t.question}</Text>
        </View>

        {showStoryStatus && (
          <View style={styles.statusCard}>
            {storiesLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={C.primary} />
                <Text style={styles.statusText}>Loading stories...</Text>
              </View>
            ) : currentState?.status === 'error' ? (
              <>
                <Text
                  accessibilityLiveRegion="polite"
                  style={styles.statusText}
                >
                  {currentState.message}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRetry((value) => value + 1)}
                  style={styles.retryButton}
                >
                  <Text style={styles.backText}>Try again</Text>
                </Pressable>
              </>
            ) : (
              <Text
                accessibilityLiveRegion="polite"
                style={styles.statusText}
              >
                {`No ${languageNames[languageId]} stories are available yet.`}
              </Text>
            )}
          </View>
        )}

        {isStories && selection?.language === languageId ? (
          <View>
            <Text style={styles.sectionTitle}>
              {t.categories[selection.category].title}
            </Text>

            {selectedStories.map((story) => (
              <Pressable
                key={story.id}
                accessibilityRole="button"
                onPress={() => openStory(story)}
                style={({ pressed }) => [
                  styles.storyCard,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.categoryTitle}>{story.title}</Text>

                {!!story.description && (
                  <Text style={styles.categoryDescription}>
                    {story.description}
                  </Text>
                )}

                <Text style={styles.exploreText}>{t.explore} →</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>
              {t.sectionTitle} 🎉
            </Text>

            <View style={styles.grid}>
              {categories.map((category) => {
                const translated = t.categories[category.id];
                const matches = stories.filter(
                  (story) => story.category === category.id
                );

                const disabled =
                  isStories && (!storiesReady || matches.length === 0);

                const englishHint =
                  languageId === 'chinese' && category.id === 'alphabet'
                    ? 'Pinyin'
                    : category.englishName;

                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityLabel={translated.title}
                    accessibilityState={{ disabled }}
                    disabled={disabled}
                    onPress={() => handleCategoryPress(category.id)}
                    style={({ pressed }) => [
                      styles.categoryCard,
                      { backgroundColor: category.color },
                      disabled && styles.disabled,
                      pressed && !disabled && styles.pressed,
                    ]}
                  >
                    <View style={styles.emojiCircle}>
                      <Text style={styles.categoryEmoji}>
                        {category.emoji}
                      </Text>
                    </View>

                    <Text style={styles.categoryTitle}>
                      {translated.title}
                    </Text>

                    {languageId !== 'english' && (
                      <Text style={styles.englishHint}>{englishHint}</Text>
                    )}

                    <Text style={styles.categoryDescription}>
                      {translated.description}
                    </Text>

                    <View style={styles.exploreButton}>
                      <Text style={styles.exploreText}>
                        {isStories && !storiesReady
                          ? '—'
                          : isStories && matches.length === 0
                            ? 'Coming soon'
                            : `${t.explore} →`}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.footerCard}>
          <Text style={styles.footerEmoji}>⭐ 🏆 ⭐</Text>
          <Text style={styles.footerTitle}>{t.encouragementTitle}</Text>
          <Text style={styles.footerDescription}>{t.encouragementText}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 50,
  },
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: C.blue,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    minHeight: 48,
    justifyContent: 'center',
    marginBottom: 20,
  },
  backText: { color: C.primary, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.55 },
  header: {
    backgroundColor: C.blue,
    borderRadius: 30,
    padding: 24,
    alignItems: 'center',
    marginBottom: 26,
  },
  headerEmoji: { fontSize: 44, marginBottom: 12 },
  greeting: {
    fontSize: 16,
    fontWeight: '700',
    color: C.primary,
    textAlign: 'center',
    marginBottom: 9,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 15,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: C.text,
    marginBottom: 17,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  categoryCard: {
    width: '48%',
    minHeight: 235,
    borderRadius: 25,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryEmoji: { fontSize: 37 },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },
  englishHint: {
    fontSize: 11,
    fontWeight: '500',
    color: C.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  categoryDescription: {
    fontSize: 12,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 12,
  },
  exploreButton: {
    backgroundColor: C.white,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  exploreText: { color: C.primary, fontSize: 13, fontWeight: '800' },
  footerCard: {
    backgroundColor: C.green,
    borderRadius: 25,
    padding: 22,
    alignItems: 'center',
  },
  footerEmoji: { fontSize: 32, marginBottom: 10 },
  footerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },
  footerDescription: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 9,
  },
  statusCard: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusText: {
    color: C.text,
    fontSize: 14,
    lineHeight: 22,
    flexShrink: 1,
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 6,
  },
  storyCard: {
    backgroundColor: C.blue,
    padding: 22,
    borderRadius: 22,
    alignItems: 'center',
    marginBottom: 16,
  },
});
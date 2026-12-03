import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LearningColors as C } from '@/constants/learning-theme';

type CategoryId = 'alphabet' | 'animals' | 'colors' | 'fruits' | 'shapes';
type ActivityId = 'lessons' | 'quizzes' | 'stories' | 'games';
type LanguageId =
  | 'english'
  | 'french'
  | 'turkish'
  | 'spanish'
  | 'chinese'
  | 'russian';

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
  comingSoon: string;
};

const translations: Record<LanguageId, Translation> = {
  english: {
    activities: {
      lessons: 'Lessons',
      quizzes: 'Quizzes',
      stories: 'Stories',
      games: 'Games',
    },
    greeting: 'Hello, Little Explorer! 🌟',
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
    comingSoon: 'This activity is coming soon!',
  },

  french: {
    activities: {
      lessons: 'Leçons',
      quizzes: 'Quiz',
      stories: 'Histoires',
      games: 'Jeux',
    },
    greeting: 'Bonjour, petit explorateur ! 🌟',
    question: "Qu'aimerais-tu découvrir aujourd'hui ?",
    sectionTitle: 'Choisis ton sujet préféré !',
    back: 'Retour',
    explore: 'Explorer',
    categories: {
      alphabet: {
        title: 'Alphabet',
        description: "Apprends l'alphabet !",
      },
      animals: { title: 'Animaux', description: 'Découvre les animaux !' },
      colors: { title: 'Couleurs', description: 'Explore les couleurs !' },
      fruits: { title: 'Fruits', description: 'Découvre les fruits !' },
      shapes: { title: 'Formes', description: 'Découvre les formes !' },
    },
    encouragementTitle: 'Bravo, petite star !',
    encouragementText:
      'Chaque jour, tu apprends quelque chose de nouveau !',
    comingSoon: 'Cette activité arrive bientôt !',
  },

  turkish: {
    activities: {
      lessons: 'Dersler',
      quizzes: 'Testler',
      stories: 'Hikâyeler',
      games: 'Oyunlar',
    },
    greeting: 'Merhaba, küçük kâşif! 🌟',
    question: 'Bugün ne keşfetmek istersin?',
    sectionTitle: 'En sevdiğin konuyu seç!',
    back: 'Geri Dön',
    explore: 'Keşfet',
    categories: {
      alphabet: { title: 'Alfabe', description: 'Alfabeyi öğren!' },
      animals: {
        title: 'Hayvanlar',
        description: 'Hayvan dostlarını tanı!',
      },
      colors: { title: 'Renkler', description: 'Renkleri keşfet!' },
      fruits: {
        title: 'Meyveler',
        description: 'Lezzetli meyveleri tanı!',
      },
      shapes: {
        title: 'Şekiller',
        description: 'Harika şekilleri öğren!',
      },
    },
    encouragementTitle: 'Harika gidiyorsun!',
    encouragementText:
      'Öğrendiğin her yeni şey seni daha da geliştirir!',
    comingSoon: 'Bu etkinlik yakında hazır olacak!',
  },

  spanish: {
    activities: {
      lessons: 'Lecciones',
      quizzes: 'Cuestionarios',
      stories: 'Cuentos',
      games: 'Juegos',
    },
    greeting: '¡Hola, pequeño explorador! 🌟',
    question: '¿Qué te gustaría explorar hoy?',
    sectionTitle: '¡Elige tu tema favorito!',
    back: 'Volver',
    explore: 'Explorar',
    categories: {
      alphabet: {
        title: 'Alfabeto',
        description: '¡Aprende el alfabeto!',
      },
      animals: {
        title: 'Animales',
        description: '¡Conoce a los animales!',
      },
      colors: {
        title: 'Colores',
        description: '¡Explora los colores!',
      },
      fruits: {
        title: 'Frutas',
        description: '¡Descubre frutas deliciosas!',
      },
      shapes: {
        title: 'Formas',
        description: '¡Descubre las formas!',
      },
    },
    encouragementTitle: '¡Lo estás haciendo genial!',
    encouragementText:
      '¡Cada cosa nueva que aprendes te convierte en una estrella!',
    comingSoon: '¡Esta actividad estará disponible pronto!',
  },

  chinese: {
    activities: {
      lessons: '课程',
      quizzes: '测验',
      stories: '故事',
      games: '游戏',
    },
    greeting: '你好，小小探险家！🌟',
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
    comingSoon: '这个活动即将推出！',
  },

  russian: {
    activities: {
      lessons: 'Уроки', quizzes: 'Викторины', stories: 'Истории', games: 'Игры',
    },
    greeting: 'Привет, маленький исследователь! 🌟',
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
    comingSoon: 'Скоро здесь появится новый урок!',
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

// Mary's existing lesson destinations.
const lessonRoutes = {
  french: {
    alphabet: '/mary/french-alphabet',
    animals: '/mary/french-animals',
    colors: '/mary/french-colors',
    fruits: '/mary/french-fruits',
    shapes: '/mary/french-shapes',
  },
  turkish: {
    alphabet: '/mary/turkish-alphabet',
    animals: '/mary/turkish-animals',
    colors: '/mary/turkish-colors',
    fruits: '/mary/turkish-fruits',
    shapes: '/mary/turkish-shapes',
  },
  spanish: {
    alphabet: '/mary/spanish-alphabet',
    animals: '/mary/spanish-animals',
    colors: '/mary/spanish-colors',
    fruits: '/mary/spanish-fruits',
    shapes: '/mary/spanish-shapes',
  },
  chinese: {
    alphabet: '/mary/chinese-alphabet',
    animals: '/mary/chinese-animals',
    colors: '/mary/chinese-colors',
    fruits: '/mary/chinese-fruits',
    shapes: '/mary/chinese-shapes',
  },
} as const;

// Mary's existing quiz destinations.
const quizRoutes = {
  french: {
    alphabet: '/mary/french-alphabet-quiz',
    animals: '/mary/french-animals-quiz',
    colors: '/mary/french-colors-quiz',
    fruits: '/mary/french-fruits-quiz',
    shapes: '/mary/french-shapes-quiz',
  },
  turkish: {
    alphabet: '/mary/turkish-alphabet-quiz',
    animals: '/mary/turkish-animals-quiz',
    colors: '/mary/turkish-colors-quiz',
    fruits: '/mary/turkish-fruits-quiz',
    shapes: '/mary/turkish-shapes-quiz',
  },
  spanish: {
    alphabet: '/mary/spanish-alphabet-quiz',
    animals: '/mary/spanish-animals-quiz',
    colors: '/mary/spanish-colors-quiz',
    fruits: '/mary/spanish-fruits-quiz',
    shapes: '/mary/spanish-shapes-quiz',
  },
  chinese: {
    alphabet: '/mary/chinese-alphabet-quiz',
    animals: '/mary/chinese-animals-quiz',
    colors: '/mary/chinese-colors-quiz',
    fruits: '/mary/chinese-fruits-quiz',
    shapes: '/mary/chinese-shapes-quiz',
  },
} as const;

// Cindy's story destinations.
const storyRoutes = {
  english: {
    alphabet: '/cindy/alphabet-story',
    animals: '/cindy/animal-story',
    colors: '/cindy/color-story',
    fruits: '/cindy/fruit-story',
    shapes: '/cindy/shapes-story',
  },
  french: {
    alphabet: '/cindy/french-alphabet-story',
    animals: '/cindy/french-animal-story',
    colors: '/cindy/french-colors-story',
    fruits: '/cindy/french-fruit-story',
    shapes: '/cindy/french-shapes-story',
  },
  turkish: {
    alphabet: '/cindy/turkish-alphabet-story',
    animals: '/cindy/turkish-animal-story',
    colors: '/cindy/turkish-colors-story',
    fruits: '/cindy/turkish-fruit-story',
    shapes: '/cindy/turkish-shapes-story',
  },
  spanish: {
    alphabet: '/cindy/spanish-alphabet-story',
    animals: '/cindy/spanish-animal-story',
    colors: '/cindy/spanish-colors-story',
    fruits: '/cindy/spanish-fruit-story',
    shapes: '/cindy/spanish-shapes-story',
  },
  chinese: {
    alphabet: '/cindy/chinese-alphabet-story',
    animals: '/cindy/chinese-animal-story',
    colors: '/cindy/chinese-colors-story',
    fruits: '/cindy/chinese-fruit-story',
    shapes: '/cindy/chinese-shapes-story',
  },
} as const;

// Cindy's game destinations.
const gameRoutes = {
  english: {
    alphabet: '/cindy/alphabet-game',
    animals: '/cindy/animal-game',
    colors: '/cindy/colors-game',
    fruits: '/cindy/fruit-game',
    shapes: '/cindy/shapes-game',
  },
  french: {
    alphabet: '/cindy/french-alphabet-game',
    animals: '/cindy/french-animal-game',
    colors: '/cindy/french-colors-game',
    fruits: '/cindy/french-fruit-game',
    shapes: '/cindy/french-shapes-game',
  },
  turkish: {
    alphabet: '/cindy/turkish-alphabet-game',
    animals: '/cindy/turkish-animal-game',
    colors: '/cindy/turkish-colors-game',
    fruits: '/cindy/turkish-fruit-game',
    shapes: '/cindy/turkish-shapes-game',
  },
  spanish: {
    alphabet: '/cindy/spanish-alphabet-game',
    animals: '/cindy/spanish-animal-game',
    colors: '/cindy/spanish-colors-game',
    fruits: '/cindy/spanish-fruit-game',
    shapes: '/cindy/spanish-shapes-game',
  },
  chinese: {
    alphabet: '/cindy/chinese-alphabet-game',
    animals: '/cindy/chinese-animal-game',
    colors: '/cindy/chinese-colors-game',
    fruits: '/cindy/chinese-fruit-game',
    shapes: '/cindy/chinese-shapes-game',
  },
} as const;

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

  const validActivity: ActivityId = isActivity(requestedActivity)
    ? requestedActivity
    : 'lessons';

  const t = translations[languageId];

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: '/mary/learning',
        params: { language: languageId },
      });
    }
  }

  function handleCategoryPress(categoryId: CategoryId) {
    // Russian Alphabet (Cyrillic) lesson.
    if (languageId === 'russian' && validActivity === 'lessons' && categoryId === 'alphabet') {
      router.push('/mary/russian-alphabet');
      return;
    }

    // Russian Animals lesson.
    if (languageId === 'russian' && validActivity === 'lessons' && categoryId === 'animals') {
      router.push('/mary/russian-animals');
      return;
    }

    // Russian Colors lesson.
    if (languageId === 'russian' && validActivity === 'lessons' && categoryId === 'colors') {
      router.push('/mary/russian-colors');
      return;
    }

    // Russian Fruits lesson.
    if (languageId === 'russian' && validActivity === 'lessons' && categoryId === 'fruits') {
      router.push('/mary/russian-fruits');
      return;
    }

    // Russian Shapes lesson
    if (languageId === 'russian' && validActivity === 'lessons' && categoryId === 'shapes') {
      router.push('/mary/russian-shapes');
      return;
    }

    // Russian lessons and quizzes will be 
    // connected as they are built.


    // MARY: Russian Alphabet Quiz
    if (
      languageId === 'russian' &&
      validActivity === 'quizzes' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/russian-alphabet-quiz');
      return;
    }

    if (
  languageId === 'russian' &&
  validActivity === 'quizzes' &&
  categoryId === 'alphabet'
) {
  router.push('/mary/russian-alphabet-quiz');
  return;
}

// Russian Animals Quiz
if (
  languageId === 'russian' &&
  validActivity === 'quizzes' &&
  categoryId === 'animals'
) {
  router.push('/mary/russian-animals-quiz');
  return;
}

// Russian Colors Quiz
if (
  languageId === 'russian' &&
  validActivity === 'quizzes' &&
  categoryId === 'colors'
) {
  router.push('/mary/russian-colors-quiz');
  return;
}

// MARY: Russian Fruits Quiz
if (
  languageId === 'russian' &&
  validActivity === 'quizzes' &&
  categoryId === 'fruits'
) {
  router.push('/mary/russian-fruits-quiz');
  return;
}

// MARY: Russian Shapes Quiz
if (
  languageId === 'russian' &&
  validActivity === 'quizzes' &&
  categoryId === 'shapes'
) {
  router.push('/mary/russian-shapes-quiz');
  return;
}

    // MARY: Mandarin Shapes Quiz
    if (
      languageId === 'chinese' &&
      validActivity === 'quizzes' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/chinese-shapes-quiz');
      return;
    }

    // MARY: Mandarin Fruits Quiz
    if (
      languageId === 'chinese' &&
      validActivity === 'quizzes' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/chinese-fruits-quiz');
      return;
    }

    // MARY: Mandarin Colors Quiz
    if (
      languageId === 'chinese' &&
      validActivity === 'quizzes' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/chinese-colors-quiz');
      return;
    }

    // MARY: Mandarin Animals Quiz
    if (
      languageId === 'chinese' &&
      validActivity === 'quizzes' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/chinese-animals-quiz');
      return;
    }

    // MARY: Mandarin Pinyin & Tones Quiz
    if (
      languageId === 'chinese' &&
      validActivity === 'quizzes' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/chinese-alphabet-quiz');
      return;
    }


    // MARY: Mandarin Shapes Lesson
    if (
      languageId === 'chinese' &&
      validActivity === 'lessons' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/chinese-shapes');
      return;
    }

    // MARY: Mandarin Fruits Lesson
    if (
      languageId === 'chinese' &&
      validActivity === 'lessons' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/chinese-fruits');
      return;
    }

    // MARY: Mandarin Colors Lesson
    if (
      languageId === 'chinese' &&
      validActivity === 'lessons' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/chinese-colors');
      return;
    }

    // MARY: Mandarin Animals Lesson
    if (
      languageId === 'chinese' &&
      validActivity === 'lessons' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/chinese-animals');
      return;
    }

    // MARY: Mandarin Pinyin and Tones (Alphabet category)
    if (
      languageId === 'chinese' &&
      validActivity === 'lessons' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/chinese-alphabet');
      return;
    }

    // MARY: Spanish Shapes Quiz
    if (
      languageId === 'spanish' &&
      validActivity === 'quizzes' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/spanish-shapes-quiz');
      return;
    }

    // MARY: Spanish Fruits Quiz
    if (
      languageId === 'spanish' &&
      validActivity === 'quizzes' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/spanish-fruits-quiz');
      return;
    }

    // MARY: Spanish Colors Quiz
    if (
      languageId === 'spanish' &&
      validActivity === 'quizzes' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/spanish-colors-quiz');
      return;
    }

    // MARY: Spanish Animals Quiz
    if (
      languageId === 'spanish' &&
      validActivity === 'quizzes' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/spanish-animals-quiz');
      return;
    }

    // MARY: Spanish Alphabet Quiz
    if (
      languageId === 'spanish' &&
      validActivity === 'quizzes' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/spanish-alphabet-quiz');
      return;
    }

    // MARY: Spanish Colors Lesson
    if (
      languageId === 'spanish' &&
      validActivity === 'lessons' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/spanish-colors');
      return;
    }

    // MARY: Spanish Animals Lesson
    if (
      languageId === 'spanish' &&
      validActivity === 'lessons' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/spanish-animals');
      return;
    }

    // MARY: Spanish Shapes Lesson
    if (
      languageId === 'spanish' &&
      validActivity === 'lessons' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/spanish-shapes');
      return;
    }

    // MARY: Spanish Fruits Lesson
    if (
      languageId === 'spanish' &&
      validActivity === 'lessons' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/spanish-fruits');
      return;
    }

    // MARY: Spanish Alphabet Lesson (NEW)
    if (
      languageId === 'spanish' &&
      validActivity === 'lessons' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/spanish-alphabet');
      return;
    }

    // MARY: Turkish Alphabet Lesson
    if (
      languageId === 'turkish' &&
      validActivity === 'lessons' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/turkish-alphabet');
      return;
    }

    // MARY: Turkish Animals Lesson
    if (
      languageId === 'turkish' &&
      validActivity === 'lessons' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/turkish-animals');
      return;
    }

    // MARY: Turkish Colors Lesson
    if (
      languageId === 'turkish' &&
      validActivity === 'lessons' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/turkish-colors');
      return;
    }

    // MARY: Turkish Fruits Lesson
    if (
      languageId === 'turkish' &&
      validActivity === 'lessons' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/turkish-fruits');
      return;
    }

    // MARY: Turkish Shapes Lesson
    if (
      languageId === 'turkish' &&
      validActivity === 'lessons' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/turkish-shapes');
      return;
    }

    // MARY: Turkish Shapes Quiz
    if (
      languageId === 'turkish' &&
      validActivity === 'quizzes' &&
      categoryId === 'shapes'
    ) {
      router.push('/mary/turkish-shapes-quiz');
      return;
    }

    // MARY: Turkish Fruits Quiz
    if (
      languageId === 'turkish' &&
      validActivity === 'quizzes' &&
      categoryId === 'fruits'
    ) {
      router.push('/mary/turkish-fruits-quiz');
      return;
    }

    // MARY: Turkish Colors Quiz
    if (
      languageId === 'turkish' &&
      validActivity === 'quizzes' &&
      categoryId === 'colors'
    ) {
      router.push('/mary/turkish-colors-quiz');
      return;
    }

    // MARY: Turkish Animals Quiz
    if (
      languageId === 'turkish' &&
      validActivity === 'quizzes' &&
      categoryId === 'animals'
    ) {
      router.push('/mary/turkish-animals-quiz');
      return;
    }

    // MARY: Turkish Alphabet Quiz
    if (
      languageId === 'turkish' &&
      validActivity === 'quizzes' &&
      categoryId === 'alphabet'
    ) {
      router.push('/mary/turkish-alphabet-quiz');
      return;
    }

    // Preserve Cindy's stories for English, French, Turkish, Spanish and Chinese.
    if (validActivity === 'stories' && languageId !== 'russian') {
      router.push({
        pathname: storyRoutes[languageId][categoryId],
        params: {
          language: languageId,
          category: categoryId,
          activity: 'stories',
        },
      });
      return;
    }

    if (validActivity === 'games' && languageId !== 'russian') {
      router.push({
        pathname: gameRoutes[languageId][categoryId],
        params: {
          language: languageId,
          category: categoryId,
          activity: 'games',
        },
      });
      return;
    }

    if (validActivity === 'lessons') {
      if (languageId === 'english') {
        router.push({
          pathname: '/mary/lesson',
          params: {
            language: languageId,
            category: categoryId,
          },
        });
        return;
      }

      if (languageId !== 'russian') {
        router.push(lessonRoutes[languageId][categoryId]);
        return;
      }
    }

    if (validActivity === 'quizzes') {
      if (languageId === 'english') {
        router.push({
          pathname: '/mary/quiz',
          params: {
            language: languageId,
            category: categoryId,
          },
        });
        return;
      }

      if (languageId !== 'russian') {
        router.push(quizRoutes[languageId][categoryId]);
        return;
      }
    }

    Alert.alert(t.categories[categoryId].title, t.comingSoon);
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
          <Text style={styles.headerTitle}>
            {t.activities[validActivity]}
          </Text>
          <Text style={styles.headerSubtitle}>{t.question}</Text>
        </View>

        <Text style={styles.sectionTitle}>
          {t.sectionTitle} 🎉
        </Text>

        <View style={styles.grid}>
          {categories.map((category) => {
            const translated = t.categories[category.id];

            const englishHint =
              languageId === 'chinese' && category.id === 'alphabet'
                ? 'Pinyin'
                : category.englishName;

            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityLabel={translated.title}
                onPress={() => handleCategoryPress(category.id)}
                style={({ pressed }) => [
                  styles.categoryCard,
                  { backgroundColor: category.color },
                  pressed && styles.pressed,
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
                  <Text style={styles.englishHint}>
                    {englishHint}
                  </Text>
                )}

                <Text style={styles.categoryDescription}>
                  {translated.description}
                </Text>

                <View style={styles.exploreButton}>
                  <Text style={styles.exploreText}>
                    {t.explore} →
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.footerCard}>
          <Text style={styles.footerEmoji}>⭐ 🏆 ⭐</Text>
          <Text style={styles.footerTitle}>
            {t.encouragementTitle}
          </Text>
          <Text style={styles.footerDescription}>
            {t.encouragementText}
          </Text>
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
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: C.blue,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: 20,
  },
  backText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  header: {
    backgroundColor: C.blue,
    borderRadius: 30,
    padding: 24,
    alignItems: 'center',
    marginBottom: 26,
  },
  headerEmoji: {
    fontSize: 44,
    marginBottom: 12,
  },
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
  categoryEmoji: {
    fontSize: 37,
  },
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
  exploreText: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  footerCard: {
    backgroundColor: C.green,
    borderRadius: 25,
    padding: 22,
    alignItems: 'center',
  },
  footerEmoji: {
    fontSize: 32,
    marginBottom: 10,
  },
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
});
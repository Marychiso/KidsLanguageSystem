import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LearningColors as C } from '@/constants/learning-theme';
import { ApiError } from '@/services/api';
import { completeStory } from '@/services/progress';
import { getStories, type StoryCategory, type StoryLanguage } from '@/services/stories';

const labels = {
  english: { saving: 'Saving progress...', failed: 'Progress could not be saved.', retry: 'Try again', close: 'Close', login: 'Sign in', missing: 'Open this story from its category page and try again.' },
  french: { saving: 'Enregistrement...', failed: 'La progression n’a pas pu être enregistrée.', retry: 'Réessayer', close: 'Fermer', login: 'Se connecter', missing: 'Ouvre cette histoire depuis sa catégorie et réessaie.' },
  turkish: { saving: 'İlerleme kaydediliyor...', failed: 'İlerleme kaydedilemedi.', retry: 'Tekrar dene', close: 'Kapat', login: 'Giriş yap', missing: 'Bu hikâyeyi kategori sayfasından açıp tekrar dene.' },
  spanish: { saving: 'Guardando progreso...', failed: 'No se pudo guardar el progreso.', retry: 'Intentar de nuevo', close: 'Cerrar', login: 'Iniciar sesión', missing: 'Abre este cuento desde su categoría e inténtalo de nuevo.' },
  chinese: { saving: '正在保存进度…', failed: '无法保存进度。', retry: '重试', close: '关闭', login: '登录', missing: '请从分类页面打开这个故事，然后重试。' },
  russian: { saving: 'Сохраняем прогресс…', failed: 'Не удалось сохранить прогресс.', retry: 'Повторить', close: 'Закрыть', login: 'Войти', missing: 'Открой эту историю из её категории и попробуй снова.' },
};

export function useStoryCompletion(language: StoryLanguage, category: StoryCategory) {
  const params = useLocalSearchParams<{ storyId?: string | string[] }>();
  const storyId = Array.isArray(params.storyId) ? params.storyId[0] : params.storyId;
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(false);
  const focused = useRef(false);
  const visit = useRef(0);
  const stopAudio = useRef<(() => void | Promise<void>) | undefined>(undefined);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    setActive(true);
    visit.current += 1;
    return () => {
      focused.current = false;
      setActive(false);
      visit.current += 1;
    };
  }, []));

  async function finish(beforeSave?: () => void | Promise<void>) {
    if (pending.current || !focused.current) return;
    pending.current = true;
    if (beforeSave) stopAudio.current = beforeSave;
    const currentVisit = visit.current;
    const isCurrent = () => mounted.current && focused.current && visit.current === currentVisit;
    setSaving(true);
    setError('');
    setNeedsLogin(false);

    try {
      await stopAudio.current?.();
      // Validate the route ID against the actual language/category catalogue.
      // Direct links may resolve an ID only when exactly one story matches.
      const stories = await getStories(language);
      const matches = stories.filter((story) => story.category === category);
      const selected = storyId
        ? matches.find((story) => story.id.toLowerCase() === storyId.toLowerCase())
        : matches.length === 1 ? matches[0] : undefined;
      if (!selected) throw new Error(labels[language].missing);
      if (!isCurrent()) return;

      await completeStory(selected.id);
      if (!isCurrent()) return;
      router.replace({
        pathname: '/mary/categories',
        params: { language, activity: 'stories' },
      });
    } catch (cause: unknown) {
      if (isCurrent()) {
        setNeedsLogin(cause instanceof ApiError && cause.status === 401);
        setError(cause instanceof Error ? cause.message : labels[language].failed);
      }
    } finally {
      pending.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  function close() {
    if (!pending.current) setError('');
  }

  return { saving, error, needsLogin, language, active, finish, close };
}

export function StoryCompletionFeedback({
  completion,
}: {
  completion: ReturnType<typeof useStoryCompletion>;
}) {
  const t = labels[completion.language];
  return (
    <Modal
      visible={completion.active && (completion.saving || !!completion.error)}
      transparent
      animationType="fade"
      onRequestClose={completion.close}
    >
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          {completion.saving ? (
            <>
              <ActivityIndicator color={C.primary} />
              <Text style={styles.text} accessibilityLiveRegion="polite">{t.saving}</Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>{t.failed}</Text>
              <Text style={styles.text} accessibilityLiveRegion="polite">{completion.error}</Text>
              <Pressable
                accessibilityRole="button"
                style={styles.button}
                onPress={() => {
                  if (completion.needsLogin) {
                    completion.close();
                    router.replace('/cindy/login');
                  } else {
                    void completion.finish();
                  }
                }}
              >
                <Text style={styles.buttonText}>{completion.needsLogin ? t.login : t.retry}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.closeButton} onPress={completion.close}>
                <Text style={styles.closeText}>{t.close}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, backgroundColor: C.white, borderRadius: 20, padding: 24, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: C.text, textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 23, color: C.text, textAlign: 'center', marginVertical: 14 },
  button: { backgroundColor: C.primary, borderRadius: 16, minHeight: 48, paddingHorizontal: 22, justifyContent: 'center' },
  buttonText: { color: C.white, fontWeight: '700' },
  closeButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 20 },
  closeText: { color: C.primary, fontWeight: '700' },
});

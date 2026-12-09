import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LearningColors as C } from '@/constants/learning-theme';
import { ApiError } from '@/services/api';
import { completeGame } from '@/services/progress';

const labels = {
  EN: { saving: 'Saving your result...', failed: 'Your result could not be saved. Please try again.', retry: 'Try again', close: 'Close', login: 'Sign in' },
  FR: { saving: 'Enregistrement du résultat…', failed: 'Ton résultat n’a pas pu être enregistré. Réessaie.', retry: 'Réessayer', close: 'Fermer', login: 'Se connecter' },
  TR: { saving: 'Sonucun kaydediliyor…', failed: 'Sonucun kaydedilemedi. Lütfen tekrar dene.', retry: 'Tekrar dene', close: 'Kapat', login: 'Giriş yap' },
  ES: { saving: 'Guardando tu resultado…', failed: 'No se pudo guardar tu resultado. Inténtalo de nuevo.', retry: 'Intentar de nuevo', close: 'Cerrar', login: 'Iniciar sesión' },
  ZH: { saving: '正在保存成绩…', failed: '无法保存成绩，请重试。', retry: '重试', close: '关闭', login: '登录' },
  RU: { saving: 'Сохраняем результат…', failed: 'Не удалось сохранить результат. Попробуй ещё раз.', retry: 'Повторить', close: 'Закрыть', login: 'Войти' },
};

type LanguageCode = keyof typeof labels;
type Category = 'Alphabet' | 'Animals' | 'Colors' | 'Fruits' | 'Shapes';
type PendingResult = { score: number; afterSave: () => void };

// Called only by a game's final-completion exit/replay handlers.
// The existing game stays visible until the server confirms the save.
export function useGameCompletion(languageCode: LanguageCode, category: Category) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [active, setActive] = useState(false);
  const pending = useRef(false);
  const saved = useRef(false);
  const mounted = useRef(false);
  const focused = useRef(false);
  const visit = useRef(0);
  const retry = useRef<PendingResult | null>(null);
  const copy = labels[languageCode];

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    visit.current += 1;
    setActive(true);
    return () => {
      focused.current = false;
      visit.current += 1;
      setActive(false);
    };
  }, []));

  function reset() {
    if (pending.current) return;
    saved.current = false;
    retry.current = null;
    setError(false);
    setNeedsLogin(false);
  }

  async function finish(score: number, afterSave: () => void): Promise<void> {
    if (pending.current || !mounted.current || !focused.current) return;
    const foreground = () => AppState.currentState == null || AppState.currentState === 'active';
    if (!foreground()) return;
    if (saved.current) {
      afterSave();
      return;
    }

    const startedVisit = visit.current;
    const isCurrent = () => mounted.current && focused.current && visit.current === startedVisit;
    pending.current = true;
    retry.current = { score, afterSave };
    setSaving(true);
    setError(false);
    setNeedsLogin(false);
    let confirmed = false;

    try {
      await completeGame({ languageCode, category, score });
      saved.current = true;
      retry.current = null;
      confirmed = true;
    } catch (failure) {
      if (mounted.current) {
        setError(true);
        setNeedsLogin(failure instanceof ApiError && failure.status === 401);
      }
    } finally {
      // Release before invoking replay, whose handler checks isBusy().
      pending.current = false;
      if (mounted.current) setSaving(false);
    }

    // A request finishing after navigation/backgrounding must not move screens.
    if (confirmed && isCurrent() && foreground()) afterSave();
  }

  const feedback = (
    <Modal
      visible={active && (saving || error)}
      transparent
      animationType="fade"
      onRequestClose={() => { if (!pending.current) setError(false); }}
    >
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          {saving ? <ActivityIndicator size="large" color={C.primary} /> : null}
          <Text accessibilityLiveRegion="polite" style={styles.message}>
            {saving ? copy.saving : copy.failed}
          </Text>
          {!saving && (
            <>
              {needsLogin ? (
                <Pressable accessibilityRole="button" style={styles.button} onPress={() => {
                  setError(false);
                  router.push('/cindy/login');
                }}>
                  <Text style={styles.buttonText}>{copy.login}</Text>
                </Pressable>
              ) : (
                <Pressable accessibilityRole="button" style={styles.button} onPress={() => {
                  const result = retry.current;
                  if (result) void finish(result.score, result.afterSave);
                }}>
                  <Text style={styles.buttonText}>{copy.retry}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" style={[styles.button, styles.secondary]} onPress={() => setError(false)}>
                <Text style={[styles.buttonText, styles.secondaryText]}>{copy.close}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  return {
    isBusy: () => pending.current,
    isSaved: () => saved.current,
    reset,
    finish,
    feedback,
  };
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.35)', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 24, backgroundColor: C.white, gap: 16 },
  message: { color: C.text, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  button: { minHeight: 48, padding: 14, borderRadius: 16, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: C.white, fontWeight: '700', fontSize: 16, textAlign: 'center' },
  secondary: { backgroundColor: C.blue },
  secondaryText: { color: C.primary },
});

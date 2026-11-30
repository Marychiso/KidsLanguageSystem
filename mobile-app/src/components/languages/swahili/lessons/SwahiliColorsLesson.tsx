import React, { useEffect, useRef, useState } from 'react';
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

// Ten common colors with child-friendly Kiswahili example sentences.
type SwahiliCard = {
  word: string; english: string; hex: string;
  note: string; example: string; exampleEnglish: string;
};

const CARDS: SwahiliCard[] = [
  { word: 'nyekundu', english: 'Red', hex: '#EF5350', note: 'Nyekundu means red.', example: 'Hii ni rangi nyekundu.', exampleEnglish: 'This is the color red.' },
  { word: 'bluu', english: 'Blue', hex: '#4285F4', note: 'Bluu is the word for blue.', example: 'Hii ni rangi ya bluu.', exampleEnglish: 'This is the color blue.' },
  { word: 'njano', english: 'Yellow', hex: '#F6D54A', note: 'Njano means yellow.', example: 'Hii ni rangi ya njano.', exampleEnglish: 'This is the color yellow.' },
  { word: 'kijani', english: 'Green', hex: '#43B96C', note: 'Kijani means green.', example: 'Hii ni rangi ya kijani.', exampleEnglish: 'This is the color green.' },
  { word: 'chungwa', english: 'Orange', hex: '#F59639', note: 'Rangi ya chungwa means orange.', example: 'Hii ni rangi ya chungwa.', exampleEnglish: 'This is the color orange.' },
  { word: 'zambarau', english: 'Purple', hex: '#965ACF', note: 'Zambarau means purple.', example: 'Hii ni rangi ya zambarau.', exampleEnglish: 'This is the color purple.' },
  { word: 'waridi', english: 'Pink', hex: '#F29BC5', note: 'Rangi ya waridi means pink.', example: 'Hii ni rangi ya waridi.', exampleEnglish: 'This is the color pink.' },
  { word: 'nyeusi', english: 'Black', hex: '#292B33', note: 'Nyeusi means black.', example: 'Hii ni rangi nyeusi.', exampleEnglish: 'This is the color black.' },
  { word: 'nyeupe', english: 'White', hex: '#FFFFFF', note: 'Nyeupe means white.', example: 'Hii ni rangi nyeupe.', exampleEnglish: 'This is the color white.' },
  { word: 'kahawia', english: 'Brown', hex: '#94623E', note: 'Kahawia means brown.', example: 'Hii ni rangi ya kahawia.', exampleEnglish: 'This is the color brown.' },
];

const PURPLE = '#6842AD';
const DARK = '#302849';
const BACKGROUND = '#F6F2FF';

export default function SwahiliColorsLesson() {
  const [index, setIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [voiceLocale, setVoiceLocale] = useState('sw-TZ');
  const [voiceReady, setVoiceReady] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const current = CARDS[index];

  const narrationId = useRef(0);
  const pauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Prefer installed Swahili voices. When enumeration has none, ask the OS
  // to speak sw-TZ directly instead of disabling the narration button.
  useEffect(() => {
    let mounted = true;
    Speech.getAvailableVoicesAsync()
      .then(voices => {
        if (!mounted) return;
        const swahili = voices.filter(v => /^sw(?:[-_]|$)/i.test(v.language));
        const rank = (v: (typeof voices)[number]) => {
          const lang = v.language.replace('_', '-').toLowerCase();
          const region = lang === 'sw-ke' ? 3 : lang === 'sw-tz' ? 2 : 1;
          const quality = v.quality === 'Enhanced' ? 1 : 0;
          return region * 10 + quality;
        };
        swahili.sort((a, b) => rank(b) - rank(a));
        const best = swahili[0];
        if (best) {
          setVoiceId(best.identifier);
          setVoiceLocale(best.language);
        } else {
          setVoiceId(null);
          setVoiceLocale('sw-TZ');
        }
        setVoiceReady(true);
      })
      .catch(() => {
        if (mounted) { setVoiceId(null); setVoiceReady(true); }
      });
    return () => { mounted = false; };
  }, []);

  function stopNarration() {
    narrationId.current += 1;
    if (pauseTimer.current !== null) {
      clearTimeout(pauseTimer.current);
      pauseTimer.current = null;
    }
    void Speech.stop();
  }

  function speakCurrent() {
    stopNarration();
    if (!soundOn || finished) return;
    const id = narrationId.current;
    setVoiceError(false);
    Speech.speak(current.word, {
      language: voiceLocale,
      ...(voiceId ? { voice: voiceId } : {}),
      rate: 0.78,
      pitch: 1,
      onError: () => { if (id === narrationId.current) setVoiceError(true); },
      onDone: () => {
        if (id !== narrationId.current) return;
        pauseTimer.current = setTimeout(() => {
          pauseTimer.current = null;
          if (id !== narrationId.current) return;
          Speech.speak(current.example, {
            language: voiceLocale,
            ...(voiceId ? { voice: voiceId } : {}),
            rate: 0.82,
            pitch: 1,
            onError: () => { if (id === narrationId.current) setVoiceError(true); },
          });
        }, 850);
      },
    });
  }

  useEffect(() => {
    if (finished || !soundOn || !voiceReady) {
      stopNarration();
      return;
    }
    const timer = setTimeout(speakCurrent, 350);
    return () => {
      clearTimeout(timer);
      stopNarration();
    };
  }, [index, soundOn, finished, voiceId, voiceLocale]);

  function goBack() {
    stopNarration();
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/mary/categories', params: { language: 'swahili', activity: 'lessons' } });
  }

  function next() {
    stopNarration();
    if (index === CARDS.length - 1) setFinished(true);
    else setIndex(i => i + 1);
  }

  function previous() {
    stopNarration();
    setIndex(i => Math.max(0, i - 1));
  }

  function replay() {
    stopNarration();
    setIndex(0);
    setFinished(false);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <TouchableOpacity accessibilityRole="button" style={styles.smallButton} onPress={goBack}>
            <Text style={styles.smallButtonText}>‹ Back</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.smallButton} onPress={() => {
            stopNarration();
            setSoundOn(v => !v);
          }}>
            <Text style={styles.smallButtonText}>{soundOn ? '🔊 Sound On' : '🔇 Sound Off'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eyebrow}>KISWAHILI • SWAHILI</Text>
        <Text style={styles.heading}>Rangi za Kiswahili 🎨</Text>
        <Text style={styles.subtitle}>Colors • Discover a rainbow of Kiswahili words!</Text>

        {finished ? (
          <View style={styles.card}>
            <Text style={styles.celebration}>🏆🎉🌟</Text>
            <Text style={styles.word}>Hongera!</Text>
            <Text style={styles.english}>Amazing! You learned {CARDS.length} color names in Kiswahili.</Text>
            <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={replay}>
              <Text style={styles.primaryText}>🔁 Learn Again</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.secondaryButton} onPress={goBack}>
              <Text style={styles.secondaryText}>Back to Categories</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>Card {index + 1} of {CARDS.length}</Text>
              <Text style={styles.progressText}>{Math.round(((index + 1) / CARDS.length) * 100)}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${((index + 1) / CARDS.length) * 100}%` }]} />
            </View>

            <View style={styles.card}>
              <Text style={styles.kind}>🎨 COLOR OF THE DAY</Text>
              <View style={styles.characterCircle}>
                <View style={[styles.colorSwatch, { backgroundColor: current.hex }]} accessibilityLabel={`${current.english} color swatch`} />
              </View>
              <Text style={styles.pinyin}>{current.word}</Text>
              <Text style={styles.word}>{current.english}</Text>
              <Text style={styles.note}>{current.note}</Text>
              <View style={styles.exampleBox}>
                <Text style={styles.exampleTitle}>Listen to a sentence</Text>
                <Text style={styles.exampleHanzi}>{current.example}</Text>
                
                <Text style={styles.exampleEnglish}>{current.exampleEnglish}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" style={styles.listenButton} onPress={speakCurrent}>
                <Text style={styles.listenText}>🔊 Hear Kiswahili</Text>
              </TouchableOpacity>
              <Text style={styles.voiceLanguage}>
                {voiceReady
                  ? voiceId
                    ? `Swahili voice: ${voiceLocale}`
                    : 'Swahili pronunciation requested from device speech engine'
                  : 'Preparing narration…'}
              </Text>
              {voiceError && (
                <Text style={styles.voiceNotice}>
                  Speech playback failed on this device. Try tapping Hear Kiswahili again.
                </Text>
              )}
            </View>
            <View style={styles.navigation}>
              <TouchableOpacity accessibilityRole="button" disabled={index === 0}
                style={[styles.secondaryButton, styles.navButton, index === 0 && styles.disabled]} onPress={previous}>
                <Text style={styles.secondaryText}>← Previous</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={[styles.primaryButton, styles.navButton]} onPress={next}>
                <Text style={styles.primaryText}>{index === CARDS.length - 1 ? 'Finish 🎉' : 'Next →'}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BACKGROUND },
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 26 },
  smallButton: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18 },
  smallButtonText: { color: PURPLE, fontSize: 14, fontWeight: '700' },
  eyebrow: { color: PURPLE, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center', fontSize: 12 },
  heading: { color: DARK, fontWeight: '900', textAlign: 'center', fontSize: 29, marginTop: 8 },
  subtitle: { color: '#766E8D', textAlign: 'center', fontSize: 15, marginTop: 8, marginBottom: 24 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  progressText: { color: '#6C6282', fontWeight: '700' },
  track: { backgroundColor: '#E1D8F7', height: 11, borderRadius: 12, overflow: 'hidden', marginBottom: 22 },
  fill: { backgroundColor: '#8C71D9', height: '100%', borderRadius: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 30, paddingHorizontal: 22, paddingVertical: 28, alignItems: 'center', shadowColor: '#9276CA', shadowOpacity: 0.11, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  kind: { fontSize: 12, fontWeight: '900', color: PURPLE, letterSpacing: 1.5 },
  characterCircle: { minHeight: 132, minWidth: 132, paddingHorizontal: 10, borderRadius: 34, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E9DDFF', marginTop: 16 },
  colorSwatch: { width: 100, height: 100, borderRadius: 28, borderWidth: 2, borderColor: '#B7A8CE' },
  pinyin: { fontSize: 31, color: DARK, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  celebration: { fontSize: 60, marginVertical: 24 },
  word: { fontSize: 27, color: DARK, fontWeight: '900', textAlign: 'center', marginTop: 4 },
  english: { fontSize: 17, color: '#7C728E', textAlign: 'center', marginTop: 7 },
  note: { textAlign: 'center', color: '#655B76', fontSize: 14, marginTop: 12, lineHeight: 21 },
  exampleBox: { backgroundColor: '#F6F2FF', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 18 },
  exampleTitle: { color: PURPLE, fontWeight: '800', fontSize: 12 },
  exampleHanzi: { fontSize: 26, color: DARK, fontWeight: '900', marginTop: 6 },
  examplePinyin: { fontSize: 19, color: PURPLE, fontWeight: '700', marginTop: 4 },
  exampleEnglish: { fontSize: 13, color: '#7C728E', marginTop: 4 },
  listenButton: { backgroundColor: '#E8F4FF', paddingHorizontal: 25, paddingVertical: 15, borderRadius: 20, marginTop: 24 },
  listenText: { color: '#3064B0', fontWeight: '800', fontSize: 17 },
  navigation: { flexDirection: 'row', gap: 12, marginTop: 18 },
  navButton: { flex: 1 },
  primaryButton: { backgroundColor: PURPLE, paddingVertical: 17, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 14 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  secondaryButton: { backgroundColor: '#E9DFFB', paddingVertical: 17, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', marginTop: 14 },
  secondaryText: { color: PURPLE, fontWeight: '800', fontSize: 16 },
  disabled: { opacity: 0.4 },
  voiceNoticeBox: { backgroundColor: '#FFF5E7', padding: 14, borderRadius: 16, marginTop: 16, width: '100%' },
  voiceNotice: { fontSize: 14, color: '#76512E', fontWeight: '700', textAlign: 'center', marginTop: 12 },
  voiceHelp: { fontSize: 13, color: '#76512E', lineHeight: 19, textAlign: 'center', marginTop: 6 },
  voiceLanguage: { fontSize: 12, color: '#6E6682', marginTop: 10 },
});

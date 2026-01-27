import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

type GameMode = '1p' | '2p' | null;

export default function HomeScreen() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<GameMode>(null);

  const startGame = () => {
    if (selectedMode) {
      router.push({
        pathname: '/game',
        params: { mode: selectedMode },
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Background dégradé */}
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Titre principal */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { fontSize: IS_PHONE ? 36 : 56 }]}>
            🗑️ GARBAGE
          </Text>
          <Text style={[styles.title, { fontSize: IS_PHONE ? 36 : 56 }]}>
            FIGHTER 🗑️
          </Text>
        </View>

        {/* Sous-titre */}
        <Text style={styles.subtitle}>CHOOSE YOUR BATTLE</Text>

        {/* Options de jeu */}
        <View style={styles.menuContainer}>
          {/* Mode 1 Joueur */}
          <Pressable
            style={({ pressed }) => [
              styles.menuButton,
              selectedMode === '1p' && styles.menuButtonSelected,
              pressed && styles.menuButtonPressed,
            ]}
            onPress={() => setSelectedMode('1p')}
          >
            <Text style={styles.buttonEmoji}>🤖</Text>
            <Text style={styles.buttonTitle}>1 PLAYER</Text>
            <Text style={styles.buttonSubtitle}>vs Computer</Text>
          </Pressable>

          {/* Mode 2 Joueurs */}
          <Pressable
            style={({ pressed }) => [
              styles.menuButton,
              selectedMode === '2p' && styles.menuButtonSelected,
              pressed && styles.menuButtonPressed,
            ]}
            onPress={() => setSelectedMode('2p')}
          >
            <Text style={styles.buttonEmoji}>👥</Text>
            <Text style={styles.buttonTitle}>2 PLAYERS</Text>
            <Text style={styles.buttonSubtitle}>Local Battle</Text>
          </Pressable>
        </View>

        {/* Bouton Jouer */}
        <Pressable
          style={({ pressed }) => [
            styles.playButton,
            !selectedMode && styles.playButtonDisabled,
            pressed && styles.playButtonPressed,
          ]}
          onPress={startGame}
          disabled={!selectedMode}
        >
          <Text style={[styles.playButtonText, { fontSize: IS_PHONE ? 22 : 28 }]}>
            ⚔️ FIGHT!
          </Text>
        </Pressable>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>HOW TO PLAY</Text>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>◀ ▶ Move</Text>
          </View>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>👊 Light Attack</Text>
          </View>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>💪 Heavy Attack</Text>
          </View>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>🛡️ Hold to Parry (-50% dmg)</Text>
          </View>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>Garbage Fighter v1.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  titleContainer: {
    marginTop: SCREEN_HEIGHT * 0.08,
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: '#e94560',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 8,
    letterSpacing: 3,
  },
  subtitle: {
    fontSize: IS_PHONE ? 14 : 18,
    color: '#e94560',
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 30,
    textAlign: 'center',
  },
  menuContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 15,
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  menuButton: {
    width: '100%',
    maxWidth: 350,
    paddingVertical: IS_PHONE ? 20 : 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  menuButtonSelected: {
    backgroundColor: 'rgba(233, 69, 96, 0.3)',
    borderColor: '#e94560',
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 8,
  },
  menuButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  buttonEmoji: {
    fontSize: IS_PHONE ? 40 : 50,
    marginBottom: 8,
  },
  buttonTitle: {
    fontSize: IS_PHONE ? 18 : 22,
    fontWeight: 'bold',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
  },
  buttonSubtitle: {
    fontSize: IS_PHONE ? 12 : 14,
    color: '#AAA',
    marginTop: 4,
  },
  playButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 50,
    paddingVertical: IS_PHONE ? 14 : 20,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    alignSelf: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
    minWidth: 200,
  },
  playButtonDisabled: {
    backgroundColor: '#555',
    borderColor: '#444',
    opacity: 0.6,
  },
  playButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  playButtonText: {
    fontWeight: 'bold',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    textAlign: 'center',
  },
  instructionsContainer: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 15,
    alignSelf: 'center',
    width: '90%',
    maxWidth: 350,
  },
  instructionsTitle: {
    fontSize: IS_PHONE ? 14 : 16,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 2,
  },
  instructionsRow: {
    marginBottom: 6,
  },
  instructionsText: {
    fontSize: IS_PHONE ? 12 : 14,
    color: '#DDD',
    textAlign: 'center',
  },
  footer: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
});


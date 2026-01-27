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

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Titre principal */}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { fontSize: IS_PHONE ? 32 : 48 }]}>
            🗑️ GARBAGE
          </Text>
          <Text style={[styles.title, { fontSize: IS_PHONE ? 32 : 48 }]}>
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
          <Text style={[styles.playButtonText, { fontSize: IS_PHONE ? 20 : 26 }]}>
            ⚔️ FIGHT!
          </Text>
        </Pressable>

        {/* Instructions compactes */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>HOW TO PLAY</Text>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>◀ ▶ Move</Text>
            <Text style={styles.instructionsText}>👊 Light</Text>
          </View>
          <View style={styles.instructionsRow}>
            <Text style={styles.instructionsText}>💪 Heavy</Text>
            <Text style={styles.instructionsText}>🛡️ Hold Parry</Text>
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
    justifyContent: 'center',
    paddingBottom: 20,
  },
  titleContainer: {
    marginTop: SCREEN_HEIGHT * 0.04,
    alignItems: 'center',
  },
  title: {
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: '#e94560',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 8,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: IS_PHONE ? 12 : 16,
    color: '#e94560',
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 8,
    marginBottom: 25,
    textAlign: 'center',
  },
  menuContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  menuButton: {
    width: '100%',
    maxWidth: 320,
    paddingVertical: IS_PHONE ? 16 : 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  menuButtonSelected: {
    backgroundColor: 'rgba(233, 69, 96, 0.3)',
    borderColor: '#e94560',
  },
  menuButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  buttonEmoji: {
    fontSize: IS_PHONE ? 32 : 42,
  },
  buttonTitle: {
    fontSize: IS_PHONE ? 16 : 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 4,
  },
  buttonSubtitle: {
    fontSize: IS_PHONE ? 10 : 12,
    color: '#AAA',
  },
  playButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 45,
    paddingVertical: IS_PHONE ? 12 : 16,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    alignSelf: 'center',
    marginBottom: 20,
    minWidth: 180,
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
    textAlign: 'center',
  },
  instructionsContainer: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'center',
    width: '90%',
    maxWidth: 320,
  },
  instructionsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 2,
  },
  instructionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 11,
    color: '#DDD',
  },
  footer: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    marginTop: 15,
  },
});


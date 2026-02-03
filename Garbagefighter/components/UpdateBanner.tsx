import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking, ActivityIndicator } from 'react-native';
import { useUpdateChecker } from '../hooks/useUpdateChecker';

export default function UpdateBanner() {
  const { updateInfo, checking, checkForUpdate } = useUpdateChecker();

  if (checking) {
    return (
      <View style={[styles.banner, styles.checkingBanner]}>
        <ActivityIndicator color="#FFF" size="small" />
        <Text style={styles.checkingText}>Vérification des mises à jour...</Text>
      </View>
    );
  }

  if (updateInfo.isDownloading) {
    return (
      <View style={[styles.banner, styles.downloadingBanner]}>
        <ActivityIndicator color="#FFF" size="small" />
        <Text style={styles.checkingText}>Téléchargement en cours...</Text>
      </View>
    );
  }

  if (!updateInfo.available) return null;

  return (
    <View style={styles.banner}>
      <View style={styles.content}>
        <Text style={styles.emoji}>🎮</Text>
        <View style={styles.textContainer}>
          <Text style={styles.title}>Mise à jour disponible !</Text>
          <Text style={styles.version}>Appuyez pour télécharger</Text>
        </View>
      </View>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        onPress={checkForUpdate}
      >
        <Text style={styles.buttonText}>⬇️ Télécharger</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#27AE60',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkingBanner: {
    backgroundColor: '#3498DB',
    justifyContent: 'center',
  },
  downloadingBanner: {
    backgroundColor: '#9B59B6',
    justifyContent: 'center',
  },
  checkingText: {
    color: '#FFF',
    marginLeft: 12,
    fontSize: 14,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emoji: {
    fontSize: 32,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  version: {
    color: '#E8F5E9',
    fontSize: 12,
    marginTop: 2,
  },
  button: {
    backgroundColor: '#FFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  buttonText: {
    color: '#27AE60',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
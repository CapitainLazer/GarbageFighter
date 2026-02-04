import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface UpdateModalProps {
  visible: boolean;
  isDownloading: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export default function UpdateModal({ visible, isDownloading, onUpdate, onDismiss }: UpdateModalProps) {
  const scaleAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start();
    } else {
      scaleAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Animated.View style={[styles.modalContainer, { transform: [{ scale: scaleAnim }] }]}>
          <LinearGradient
            colors={['#3498DB', '#2980B9', '#1F618D']}
            style={styles.gradient}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>🎮</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>NEW</Text>
              </View>
            </View>

            {/* Content */}
            <Text style={styles.title}>Mise à jour disponible !</Text>
            <Text style={styles.subtitle}>
              Une nouvelle version de Garbage Fighter est prête.
            </Text>

            <View style={styles.features}>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>✨</Text>
                <Text style={styles.featureText}>Corrections de bugs</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>🚀</Text>
                <Text style={styles.featureText}>Améliorations</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>🎯</Text>
                <Text style={styles.featureText}>Nouvelles fonctionnalités</Text>
              </View>
            </View>

            {/* Buttons */}
            <View style={styles.buttonContainer}>
              {isDownloading ? (
                <View style={styles.downloadingContainer}>
                  <ActivityIndicator color="#FFF" size="large" />
                  <Text style={styles.downloadingText}>Téléchargement...</Text>
                </View>
              ) : (
                <>
                  <Pressable
                    style={({ pressed }) => [
                      styles.updateButton,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={onUpdate}
                  >
                    <Text style={styles.updateButtonText}>⬇️ TÉLÉCHARGER</Text>
                  </Pressable>

                  <Pressable
                    style={({ pressed }) => [
                      styles.laterButton,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={onDismiss}
                  >
                    <Text style={styles.laterButtonText}>Plus tard</Text>
                  </Pressable>
                </>
              )}
            </View>

            {/* Warning */}
            <View style={styles.warningContainer}>
              <Text style={styles.warningIcon}>⚠️</Text>
              <Text style={styles.warningText}>
                Recommandé pour une meilleure expérience
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: Math.min(width - 40, 400),
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  gradient: {
    padding: 32,
    alignItems: 'center',
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  icon: {
    fontSize: 80,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: -10,
    backgroundColor: '#E74C3C',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#E8F5E9',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  features: {
    width: '100%',
    marginBottom: 28,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 12,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '500',
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  updateButton: {
    backgroundColor: '#27AE60',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  updateButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  laterButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  laterButtonText: {
    color: '#E8F5E9',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  downloadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  downloadingText: {
    color: '#FFF',
    fontSize: 16,
    marginTop: 12,
    fontWeight: '600',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  warningIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  warningText: {
    color: '#FFE082',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
});

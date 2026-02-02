import { useEffect, useState } from 'react';
import { Platform, Linking, Alert } from 'react-native';
import Constants from 'expo-constants';

// ⚠️ MODIFIER AVEC TON INFO GITLAB
const GITLAB_PROJECT_ID = 'CapitainLazer/minijeux-expo-rc'; // Exemple: 'john/minijeux-expo-rc'
const GITLAB_URL = 'https://gitlab.com';

const CHECK_INTERVAL = 3600000; // 1 heure

interface UpdateInfo {
  available: boolean;
  latestVersion: string;
  downloadUrl: string;
  changelog: string;
}

export function useUpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [checking, setChecking] = useState(false);

  // Récupérer la version depuis app.config.js
  const currentVersion = Constants.expoConfig?.version || '1.0.0';

  const checkForUpdate = async () => {
    if (Platform.OS !== 'android') return;
    
    // Ne pas vérifier les mises à jour en mode dev
    if (__DEV__) {
      console.log('[Update] Vérification désactivée en mode développement');
      return;
    }
    
    setChecking(true);

    try {
      const encodedProjectId = encodeURIComponent(GITLAB_PROJECT_ID);
      
      const response = await fetch(
        `${GITLAB_URL}/api/v4/projects/${encodedProjectId}/releases`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );
      
      if (!response.ok) {
        console.log('[Update] Pas de mise à jour disponible');
        setChecking(false);
        return;
      }

      const releases = await response.json();
      
      if (releases.length === 0) {
        console.log('Aucune release trouvée');
        setChecking(false);
        return;
      }

      const latestRelease = releases[0];
      
      // Extraire la version du tag (format: v1.0.0-build123)
      const tagMatch = latestRelease.tag_name.match(/v?(\d+\.\d+\.\d+)/);
      const latestVersion = tagMatch ? tagMatch[1] : latestRelease.tag_name;

      console.log(`Current version: ${currentVersion}, Latest: ${latestVersion}`);

      if (isNewerVersion(latestVersion, currentVersion)) {
        const apkLink = latestRelease.assets?.links?.find((link: any) =>
          link.name?.includes('.apk') || link.url?.includes('.apk')
        );

        if (apkLink) {
          setUpdateInfo({
            available: true,
            latestVersion,
            downloadUrl: apkLink.url,
            changelog: latestRelease.description || 'Nouvelle version disponible !',
          });

          showUpdateAlert(latestVersion, apkLink.url, latestRelease.description);
        }
      } else {
        console.log('✅ Application à jour');
      }
    } catch (error) {
      // Gestion silencieuse des erreurs réseau
      console.log('[Update] Impossible de vérifier les mises à jour:', error instanceof Error ? error.message : 'Network error');
    }

    setChecking(false);
  };

  const isNewerVersion = (latest: string, current: string): boolean => {
    const latestParts = latest.split('.').map(Number);
    const currentParts = current.split('.').map(Number);

    for (let i = 0; i < Math.max(latestParts.length, currentParts.length); i++) {
      const l = latestParts[i] || 0;
      const c = currentParts[i] || 0;
      if (l > c) return true;
      if (l < c) return false;
    }
    return false;
  };

  const showUpdateAlert = (version: string, downloadUrl: string, changelog: string) => {
    const shortChangelog = changelog.split('\n').slice(0, 3).join('\n') || 'Nouvelle version disponible';
    
    Alert.alert(
      '🎮 Mise à jour disponible !',
      `Version ${version} est maintenant disponible.\n\nVoulez-vous la télécharger ?`,
      [
        {
          text: 'Plus tard',
          style: 'cancel',
        },
        {
          text: 'Télécharger',
          onPress: () => {
            console.log('Ouverture du lien:', downloadUrl);
            Linking.openURL(downloadUrl).catch(err => 
              Alert.alert('Erreur', 'Impossible d\'ouvrir le lien de téléchargement')
            );
          },
          style: 'default',
        },
      ]
    );
  };

  useEffect(() => {
    const timeout = setTimeout(checkForUpdate, 3000);
    const interval = setInterval(checkForUpdate, CHECK_INTERVAL);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  return {
    updateInfo,
    checking,
    checkForUpdate,
  };
}
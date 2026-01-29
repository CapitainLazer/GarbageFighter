import { useEffect, useState } from 'react';
import { Platform, Linking, Alert } from 'react-native';
import Constants from 'expo-constants';

// ⚠️ MODIFIER AVEC TES INFOS GITLAB
const GITLAB_PROJECT_ID = 'TON-USERNAME/garbage-fighter'; // Ex: 'john/garbage-fighter'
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

  const currentVersion = Constants.expoConfig?.version || '1.0.0';

  const checkForUpdate = async () => {
    if (Platform.OS !== 'android') return;
    
    setChecking(true);

    try {
      // Encoder le project ID pour l'URL
      const encodedProjectId = encodeURIComponent(GITLAB_PROJECT_ID);
      
      // Récupérer la dernière release GitLab
      const response = await fetch(
        `${GITLAB_URL}/api/v4/projects/${encodedProjectId}/releases`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );
      
      if (!response.ok) {
        console.log('Pas de mise à jour disponible');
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
      const latestVersion = latestRelease.tag_name.replace('v', '').split('-')[0];

      // Comparer les versions
      if (isNewerVersion(latestVersion, currentVersion)) {
        // Trouver le lien de l'APK
        const apkLink = latestRelease.assets?.links?.find((link: any) =>
          link.name?.includes('.apk') || link.link_type === 'package'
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
      }
    } catch (error) {
      console.error('Erreur vérification MAJ:', error);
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
    // Extraire la première ligne du changelog
    const shortChangelog = changelog.split('\n')[0] || 'Nouvelle version disponible';
    
    Alert.alert(
      '🎮 Mise à jour disponible !',
      `Version ${version}\n\n${shortChangelog}\n\nVoulez-vous télécharger maintenant ?`,
      [
        {
          text: 'Plus tard',
          style: 'cancel',
        },
        {
          text: 'Voir détails',
          onPress: () => {
            Alert.alert('Changelog', changelog);
          },
        },
        {
          text: 'Télécharger',
          onPress: () => Linking.openURL(downloadUrl),
          style: 'default',
        },
      ]
    );
  };

  // Vérifier au lancement
  useEffect(() => {
    // Attendre 3 secondes avant de vérifier (laisser l'app charger)
    const timeout = setTimeout(checkForUpdate, 3000);

    // Vérifier toutes les heures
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
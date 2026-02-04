import { useEffect, useState } from 'react';
import { Platform, Alert } from 'react-native';
import * as Updates from 'expo-updates';

const CHECK_INTERVAL = 300000; // 5 minutes

interface UpdateInfo {
  available: boolean;
  isDownloading: boolean;
  showModal: boolean;
}

export function useUpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo>({
    available: false,
    isDownloading: false,
    showModal: false,
  });
  const [checking, setChecking] = useState(false);

  const checkForUpdate = async () => {
    // Ne vérifier que si on n'est pas en dev et si expo-updates est disponible
    if (__DEV__ || !Updates.isEnabled) {
      return;
    }

    setChecking(true);

    try {
      const update = await Updates.checkForUpdateAsync();

      if (update.isAvailable) {
        setUpdateInfo({ available: true, isDownloading: false, showModal: true });
        showUpdateAlert();
      }
    } catch (error) {
      console.log('[Update] Erreur vérification:', error);
    }

    setChecking(false);
  };

  const downloadAndApplyUpdate = async () => {
    setUpdateInfo({ available: true, isDownloading: true, showModal: false });

    try {
      await Updates.fetchUpdateAsync();
      
      Alert.alert(
        '✅ Mise à jour téléchargée',
        'L\'application va redémarrer pour appliquer la mise à jour.',
        [
          {
            text: 'Redémarrer',
            onPress: async () => {
              await Updates.reloadAsync();
            },
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de télécharger la mise à jour');
      setUpdateInfo({ available: false, isDownloading: false, showModal: false });
    }
  };

  const dismissModal = () => {
    setUpdateInfo(prev => ({ ...prev, showModal: false }));
  };⚠️ Il est recommandé de télécharger la mise à jour pour profiter des dernières corrections et améliorations.',
      [
        {
          text: 'Plus tard',
          style: 'cancel',
          onPress: dismissModal,
        },
        {
          text: '⬇️ Télécharger maintenant',
          onPress: downloadAndApplyUpdate,
          style: 'default',
        },
      ],
      { cancelable: false } {
          text: 'Télécharger',
          onPress: downloadAndApplyUpdate,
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
    dismissModal,
    downloadAndApplyUpdate,
    };
  }, []);

  return {
    updateInfo,
    checking,
    checkForUpdate,
  };
}
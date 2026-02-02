# 📱 Télécharger l'APK sur Android

## Statut du Build

**Build ID**: 45a54177-a03d-4636-b997-6af1924edcc9  
**Statut**: En file d'attente  
**Suivi**: https://expo.dev/accounts/capitainlazer/projects/garbage-fighter/builds/45a54177-a03d-4636-b997-6af1924edcc9

## Méthode 1 : QR Code (Recommandé)

1. Ouvrez le lien ci-dessus sur votre ordinateur
2. Attendez que le build soit terminé (Status: "Finished")
3. Un QR code apparaîtra avec le texte "Install"
4. Scannez le QR code avec votre téléphone Android
5. Téléchargez et installez l'APK

## Méthode 2 : Commande CLI

Une fois le build terminé, exécutez :

```bash
cd Garbagefighter
eas build:list --platform android --limit 1 --json > build-info.json
cat build-info.json | grep -o '"url":"[^"]*"' | cut -d'"' -f4
```

Cela affichera l'URL directe de téléchargement.

## Méthode 3 : Depuis GitLab (via Pipeline)

Si vous lancez le job `build_android` dans GitLab CI/CD :

1. Allez dans **CI/CD → Pipelines**
2. Cliquez sur le job `build_android` (une fois qu'il est terminé)
3. L'URL de l'APK sera dans les logs

## Méthode 4 : Email/Partage

Expo peut vous envoyer un email avec le lien de téléchargement :

```bash
eas build:list --platform android --limit 1
```

Puis partagez l'URL "Application Archive URL" par email/WhatsApp/Telegram.

## Installation sur Android

⚠️ **Important** : Vous devez autoriser l'installation d'applications de sources inconnues :

1. **Paramètres** → **Sécurité** → **Sources inconnues** (ou **Installer des apps inconnues**)
2. Activez pour le navigateur/gestionnaire de fichiers que vous utilisez
3. Téléchargez l'APK
4. Ouvrez le fichier téléchargé
5. Appuyez sur **Installer**

## Vérifier l'état du build

```bash
# Toutes les 5 minutes
watch -n 300 'eas build:list --platform android --limit 1 --non-interactive'

# Ou manuellement
eas build:list --platform android --limit 1
```

## Téléchargement direct via wget

Une fois l'URL disponible :

```bash
# Récupérer l'URL
APK_URL=$(eas build:list --platform android --limit 1 --json | grep -o '"url":"[^"]*"' | cut -d'"' -f4)

# Télécharger
wget "$APK_URL" -O garbagefighter.apk

# Transférer sur téléphone via adb
adb install garbagefighter.apk
```

## Temps d'attente

- **Free tier** : 30-60 minutes
- **Build Priority** : Immédiat (plan payant)

Actuellement en file d'attente Free tier.

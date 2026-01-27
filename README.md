# 🗑️ Garbage Fighter - Dev Guide

**Jeu de combat 2D minimaliste** | React Native + TypeScript | **Réalisable en 4h**

---

## 🎯 Concept Core

Deux poubelles s'affrontent. Chaque coup fait tomber un déchet. **5 coups = KO**.

**Mécaniques**:
- **Attaque légère**: 1 dégât, portée 50px, cooldown 300ms
- **Attaque lourde**: 2 dégâts, portée 60px, cooldown 800ms  
- **Parade**: Bloque pendant 500ms, étourdit l'attaquant si réussie

**IA Bot**: Avance si loin (>60px), attaque si proche, parade aléatoire toutes les 3-5s

---

## 🏗️ Stack & Architecture

```
Expo (TS) + React Native Animated
Orientation: Landscape forcée

src/
├── screens/GameScreen.tsx    # Boucle principale
├── components/
│   ├── Player.tsx            # View colorée 200x200
│   ├── Controls.tsx          # Boutons ←→ A B X
│   └── BotController.tsx     # Hook useBot
└── utils/collision.ts        # Math.abs(p1.x - p2.x)
```

---

## ⚡ Roadmap (4h)

| Heure | Objectifs |
|-------|-----------|
| **H1** | 2 joueurs (View), déplacement H, limites écran |
| **H2** | Collision `distance < range`, système hits, cooldowns |
| **H3** | Bot autonome (useEffect + setInterval), parade |
| **H4** | Game Over, reset, flash rouge sur impact, déchets au sol |

---

## 🤖 Prompts Clés

**Setup**:
```
GameScreen.tsx: 2 View (rouge/bleue 200x200), x=50 et x=300.
Boutons ←→ pour ±10px. Limites 0 < x < screenWidth.
```

**Combat**:
```
PlayerState { x, hits:5, isAttacking, cooldown }.
detectHit(attacker, defender, range). 
handleLightAttack (300ms), handleHeavyAttack (800ms).
```

**Bot**:
```
useBot: Si abs(bot.x - player.x) > 60 → avance.
Si < 60 → 70% light / 30% heavy. setInterval(100ms).
```

---

## 🚫 Time Killers à Éviter

| ❌ Non | ✅ Oui |
|--------|--------|
| Sprites animés | Emojis 🗑️ |
| Saut/gravité | 1D horizontal uniquement |
| Hitbox complexes | `Math.abs(x1-x2) < range` |
| Multiplayer réseau | Local vs Bot |

**Règle**: >15min sur une feature = **skip ou simplifie**

---

## 📐 Collision Simplifié

```typescript
const distance = Math.abs(player1.x - player2.x);
const hit = distance < ATTACK_RANGE && !defender.isParrying;
if (hit) defender.hits--;
```

---

## ✅ Checklist MVP

- [ ] Déplacement joueur 1
- [ ] Attaques retirent HP en portée
- [ ] Bot attaque auto
- [ ] Game Over à 0 HP + Reset
- [ ] Cooldowns fonctionnels
- [ ] Orientation paysage

---

**Philosophie**: Jouable > Beau > Complexe
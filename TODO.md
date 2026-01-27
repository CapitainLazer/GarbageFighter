# TODO: Replace Controls with Improved D-Pad

## Plan

### Files to Edit:
1. `Garbagefighter/components/Controls.tsx` - Replace circular D-Pad with 2-button D-Pad (LEFT/RIGHT)
2. `Garbagefighter/app/(tabs)/game.tsx` - Add hold-to-parry functionality
3. `Garbagefighter/hooks/useBot.ts` - Update hook to support hold-to-parry

### Changes:

#### 1. Controls.tsx:
- Remove circular D-Pad with center piece
- Create simple 2-button D-Pad (LEFT arrow, RIGHT arrow)
- Keep action buttons (LIGHT, HEAVY, PARRY)
- Add hold detection for PARRY button using onPressIn/onPressOut

#### 2. game.tsx:
- Add `handleParryStart` and `handleParryEnd` callbacks
- Update attack handling to reduce damage by 50% when defender is parrying

#### 3. useBot.ts:
- Update interface to use `onParryStart` and `onParryEnd`
- Bot parries for 1 second then releases

---
## Implementation Steps:
- [x] 1. Rewrite Controls.tsx with new D-Pad layout
- [x] 2. Update game.tsx with hold-to-parry logic
- [x] 3. Update useBot.ts with new parry functions
- [x] 4. Add 50% damage reduction when parrying



# TODO List - Combat & Nav Bar Fixes

## Combat System Fixes
- [x] Fix handleAttack stale closure issues in game.tsx
- [x] Add attack lock to prevent animation conflicts
- [x] Fix parry cooldown to not conflict with attack cooldowns
- [x] Improve bot AI state synchronization in useBot.ts
- [x] Fix collision detection in utils/collision.ts
- [x] Fix player spawn positions (bot spawning on player after loading)

## Nav Bar Fixes
- [x] Make tab bar responsive based on screen width
- [x] Fix animation drivers for proper compatibility
- [x] Improve modal positioning
- [x] Increase touch targets for burger menu

## Testing
- [ ] Test combat system (1P vs Bot)
- [ ] Test combat system (2P local)
- [ ] Test nav bar animations
- [ ] Test on different screen sizes

## Changes Made

### game.tsx (Combat Fixes)
- Rewrote `handleAttack` to use proper functional state updates
- Fixed stale closure issues by processing attacks with fresh state
- Added proper range checking with current positions
- Improved cooldown management to prevent conflicts

### game.tsx (Spawn Position Fix)
- Added `getInitialPositions` helper function for consistent positioning
- Added `isMounted` ref to prevent updates before component is ready
- Positions are now properly set after loading completes
- Reset game function now uses the helper for consistency

### useBot.ts (Bot AI Improvements)
- Added proper state synchronization with refs
- Improved AI decision-making based on distance
- Added attack/parry flags to prevent overlapping actions
- Reduced AI update interval for smoother gameplay (50ms)
- Better cooldown management based on attack configs

### _layout.tsx (Nav Bar Fixes)
- Made tab bar responsive: `IS_PHONE ? Math.min(SCREEN_WIDTH * 0.85, 200) : 220`
- Increased tab bar height for better touch targets
- Fixed menu translate animation to use screen width percentage
- Increased burger menu touch target to 44x44 minimum
- Changed animation drivers from `useNativeDriver: true` to `false` for better compatibility


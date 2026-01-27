# TODO: Menu & UI Improvements

## New Requirements:
1. Rounder buttons for better visual appearance
2. Create a main menu landing page for choosing player count
3. Support vertical 2-player format (1 player on each side of phone)

## Implementation Plan:

### Step 1: Update Controls.tsx (Rounder Buttons)
- Increase borderRadius for all buttons
- Make buttons more circular/rounded
- Add subtle shadows for depth

### Step 2: Create Main Menu (index.tsx)
- Replace index.tsx with a menu page
- Options: "1 Player vs Bot" and "2 Players"
- Add title and visual styling

### Step 3: Update Game Mode Handling
- Add state for game mode (1P or 2P)
- When 2P mode: position players on opposite sides
- Update Controls.tsx to show appropriate controls for each player

### Step 4: Add Player Selection State
- Pass selected mode to game screen
- Handle different control schemes for 2P mode

---
## Implementation Steps:
- [x] 1. Update Controls.tsx with rounder buttons
- [x] 2. Create main menu landing page (index.tsx)
- [x] 3. Add game mode selection to game.tsx
- [x] 4. Support vertical 2-player format



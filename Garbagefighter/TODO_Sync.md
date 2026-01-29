# Game State Synchronization Plan

## Requirements:
- Only host (player1) should run game logic (hit detection, damage)
- Guest (player2) sends inputs, receives authoritative state from host
- Host broadcasts game state every 100ms
- Guest applies received state immediately
- Sync: Player movements, attacks (with hit detection result), Parry activation, HP changes, Game over condition
- Add "desync detected" warning if states differ too much
- Keep network traffic minimal (only send changes)
- Automatic reconnection handling with exponential backoff

## Tasks:
- [x] 1. Update useMultiplayer.ts - Add sendGameState function for host
- [x] 2. Update game.tsx - Host uses sendGameState, guest receives authoritative state
- [x] 3. Add proper desync detection with thresholds
- [x] 4. Update game types if needed
- [x] 5. Add automatic reconnection handling

## Changes:

### 1. useMultiplayer.ts:
- Add `sendGameState(gameState: GameState)` - broadcasts complete game state via broadcast channel
- Add `pendingInputs` to return type - queue of inputs sent by guest
- Enhanced channel management with refs for proper cleanup
- Process guest inputs with deduplication
- **Reconnection handling**:
  - Detect when Supabase channel disconnects (CHANNEL_ERROR, TIMED_OUT, CLOSED)
  - Attempt reconnection with exponential backoff (1s, 2s, 4s, 8s max)
  - Maximum 5 retry attempts
  - Preserve game state during reconnection via `lastGameStateRef`
  - Resume from last known state after reconnect
  - Return `connectionState`: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed'
  - Add `retryCount` and `reconnect()` function for manual retry

### 2. game.tsx:
- Host: Broadcast complete game state using sendGameState (instead of sendMove)
- Guest: Apply authoritative state from latestGameState immediately
- Guest: Send inputs (direction, attackType, parryStart, parryEnd) to host
- Desync detection comparing local state vs authoritative state:
  - HP threshold: >1 difference triggers warning
  - Position threshold: >50px difference triggers warning
- Only host runs game logic (hit detection, damage calculation)
- Process pending guest inputs on host with deduplication
- **Visual connection indicators**:
  - Colored dot: 🟢 green (connected), 🟡 yellow (connecting), 🔵 blue (reconnecting), 🔴 red (disconnected), ⚫ dark red (failed)
  - "Reconnecting... (N/5)" message during retries
  - "Return to Menu" button when all retries fail
  - "Retry Now" button for manual reconnection
  - Show "Reconnected! Resuming game..." on success

### 3. types/game.types.ts:
- Updated `winner` type to `1 | 2 | number | null` for TypeScript compatibility


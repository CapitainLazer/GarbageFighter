# Multiplayer Functionality - Manual Test Checklist

> **Test Device Requirements:** Two devices (phones or emulators) with the app installed
> 
> **Time Required:** 15-20 minutes for full test cycle

---

## 1. Setup Steps

### 1.1 Install Dependencies
```bash
cd Garbagefighter
npm install
npx expo install @supabase/supabase-js
```

### 1.2 Configure Supabase
Create a `.env` file in the Garbagefighter directory:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 1.3 Create Supabase Tables
Run this SQL in your Supabase SQL Editor:

```sql
-- Create rooms table
CREATE TABLE rooms (
  id TEXT PRIMARY KEY,
  player1_id TEXT NOT NULL,
  player2_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
```

### 1.4 Start the App
```bash
npx expo start
```

---

## 2. Test Cases

### TEST 1: Create Room and Copy ID

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1.1 | Open app on Device A | App loads normally |
| 1.2 | Tap "Create Room" button | Green button, room created |
| 1.3 | Wait for "Waiting for opponent..." | Room ID displayed, spinner visible |
| 1.4 | Copy the Room ID shown | ID should be ~36 characters |

**✅ Pass Criteria:** Room ID is displayed and can be copied

---

### TEST 2: Join Room from Second Device

| Step | Action | Expected Result |
|------|--------|-----------------|
| 2.1 | Open app on Device B | App loads normally |
| 2.2 | Enter copied Room ID in TextInput | ID appears in input field |
| 2.3 | Tap "Join Room" button | Blue button, joins room |
| 2.4 | Wait for "Connected!" | Both devices show "Connected!" |
| 2.5 | Check host/guest status | Device A shows "HOST", Device B shows "GUEST" |

**✅ Pass Criteria:** Both devices connect, status changes to "Connected!"

---

### TEST 3: Both Players Can Move

| Step | Action | Expected Result |
|------|--------|-----------------|
| 3.1 | On Device A, move left/right | P1 character moves smoothly |
| 3.2 | On Device B, move left/right | P2 character moves smoothly |
| 3.3 | Move both simultaneously | Both characters move independently |
| 3.4 | Check connection status | Still shows "Connected" (green dot) |

**✅ Pass Criteria:** Both players can move freely without lag

---

### TEST 4: Attacks Register on Both Sides

| Step | Action | Expected Result |
|------|--------|-----------------|
| 4.1 | On Device A, tap Light Attack (👊) | P1 attacks, animation plays |
| 4.2 | On Device B, verify P1 attack visible | P1 attack animation syncs |
| 4.3 | On Device B, tap Heavy Attack (💪) | P2 attacks, animation plays |
| 4.4 | On Device A, verify P2 attack visible | P2 attack animation syncs |
| 4.5 | Check HP on both devices | HP updates match on both screens |

**✅ Pass Criteria:** Attacks sync within ~100ms, HP updates correctly

---

### TEST 5: Parry Blocks Attacks

| Step | Action | Expected Result |
|------|--------|-----------------|
| 5.1 | On Device B, hold Parry (🛡️) | P2 enters parry stance |
| 5.2 | On Device A, attack P2 while parrying | Attack connects but damage reduced |
| 5.3 | Check HP difference | P2 takes 50% damage (1 instead of 2) |
| 5.4 | Release parry | P2 exits parry stance |

**✅ Pass Criteria:** Parry reduces damage by 50% on both devices

---

### TEST 6: Game Over Syncs Correctly

| Step | Action | Expected Result |
|------|--------|-----------------|
| 6.1 | Continue attacks until one player reaches 0 HP | HP reaches 0 |
| 6.2 | Check both devices | Both show same HP values |
| 6.3 | Verify Game Over modal | Winner announced on BOTH devices |
| 6.4 | Check "Rematch" button | Available on both screens |

**✅ Pass Criteria:** Game over appears simultaneously on both devices

---

### TEST 7: Reconnection After Network Loss

| Step | Action | Expected Result |
|------|--------|-----------------|
| 7.1 | While connected, enable Airplane Mode on Device B | Connection indicator turns red |
| 7.2 | Wait 5 seconds | "Reconnecting..." appears with countdown |
| 7.3 | Disable Airplane Mode | After 1-2 attempts, "Reconnected!" appears |
| 7.4 | Verify game resumes | Game continues from last state |
| 7.5 | Force 5 failed retries | "Connection Lost" + "Return to Menu" button |

**✅ Pass Criteria:** Auto-reconnect works within 5 attempts max

---

## 3. Expected Results Summary

| Test | Pass Condition |
|------|----------------|
| Create Room | Room ID displayed within 2 seconds |
| Join Room | Connected within 3 seconds of joining |
| Movement | < 50ms latency, smooth animation |
| Attacks | < 100ms latency, HP matches |
| Parry | Damage reduction works on both sides |
| Game Over | Both devices show same winner |
| Reconnection | Max 5 retries, resume from last state |

---

## 4. Common Issues and Solutions

### Issue: "Room not found" when joining
**Solution:** 
- Verify Room ID is copied correctly (36 characters)
- Room creator must be in "Waiting for opponent..." screen
- Room expires after 5 minutes of inactivity

### Issue: Players can't see each other's attacks
**Solution:**
- Check both devices show "Connected" (green dot)
- Verify Supabase realtime is enabled
- Check internet connection

### Issue: HP values differ between devices
**Solution:**
- This is normal during active combat (predictions)
- HP should sync within 500ms after attack animation
- If persists, try "Rematch" to resync

### Issue: "Connection Lost" after network issues
**Solution:**
- Wait for automatic reconnection (up to 5 retries)
- Tap "Retry Now" for manual reconnection
- If all fail, tap "Return to Menu" and create new room

### Issue: Parry not reducing damage
**Solution:**
- Player must be parrying WHEN attack connects
- Parry has a cooldown after releasing
- Visual indicator shows parry is active

### Issue: App crashes on room creation
**Solution:**
- Check Supabase credentials in .env
- Verify rooms table exists
- Check internet connection

---

## 5. Performance Benchmarks

### Target Metrics

| Metric | Target | Acceptable | Poor |
|--------|--------|------------|------|
| Movement Latency | < 50ms | < 100ms | > 200ms |
| Attack Sync | < 100ms | < 200ms | > 500ms |
| HP Sync | < 200ms | < 500ms | > 1000ms |
| Reconnection Time | < 3s | < 8s | > 15s |
| Frame Rate | 60 FPS | 30 FPS | < 20 FPS |

### How to Measure

1. **Latency:** Count seconds between button press and character action
2. **FPS:** Check Expo Dev Tools performance monitor
3. **Reconnection:** Time from disconnect to "Reconnected!" message

### Performance Tips

- Use stable WiFi connection for best results
- Close other apps consuming bandwidth
- Avoid testing on cellular if possible
- Keep devices within 3 meters of WiFi router

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────────┐
│              MULTIPLAYER QUICK START                     │
├─────────────────────────────────────────────────────────┤
│  DEVICE A (HOST):           DEVICE B (GUEST):          │
│  1. Tap "Create Room"       1. Wait for Room ID         │
│  2. Copy Room ID            2. Enter Room ID            │
│  3. Wait for opponent       3. Tap "Join Room"          │
│  4. Start Game              4. Wait for "Connected!"     │
├─────────────────────────────────────────────────────────┤
│  CONNECTION STATUS INDICATORS:                          │
│  🟢 Green  = Connected                                  │
│  🟡 Yellow = Connecting                                 │
│  🔵 Blue   = Reconnecting... (N/5)                      │
│  🔴 Red    = Disconnected                               │
│  ⚫ Dark   = Connection Lost (Return to Menu)           │
├─────────────────────────────────────────────────────────┤
│  TROUBLESHOOTING:                                       │
│  • Not connected? → Check WiFi / Airplane mode          │
│  • HP different? → Wait 2s for sync                     │
│  • Can't join? → Verify Room ID / Room not expired      │
│  • Parry not working? → Must hold during attack         │
└─────────────────────────────────────────────────────────┘
```

---

## Test Sign-Off

| Tester Name | Date | Devices Used |
|-------------|------|--------------|
| | | |

| Test | Pass | Fail | Notes |
|------|------|------|-------|
| Create Room | ☐ | ☐ | |
| Join Room | ☐ | ☐ | |
| Movement | ☐ | ☐ | |
| Attacks | ☐ | ☐ | |
| Parry | ☐ | ☐ | |
| Game Over | ☐ | ☐ | |
| Reconnection | ☐ | ☐ | |

**Overall Result:** ☐ PASSED  ☐ FAILED

---
*Last Updated: 2024 | For Garbagefighter v1.0*


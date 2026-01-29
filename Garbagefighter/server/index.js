const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configure CORS for React Native clients
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// Constants for move validation
const MAX_MOVE_SPEED = 20; // Maximum pixels per move
const SCREEN_WIDTH = 1200; // Reference screen width for boundary checks
const PLAYER_SIZE = 120;

// In-memory storage for rooms
const rooms = new Map();

// Console logging helper
const log = (message, data = '') => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`, data);
};

/**
 * Validate player move
 * @param {Object} playerState - The player state to validate
 * @returns {Object} - { valid: boolean, error?: string, sanitizedState?: Object }
 */
const validateMove = (playerState) => {
  // Check required fields
  if (typeof playerState.x !== 'number') {
    return { valid: false, error: 'Invalid x coordinate' };
  }

  // Check boundaries
  if (playerState.x < 0) {
    return { valid: false, error: 'Player out of bounds (left)' };
  }
  if (playerState.x > SCREEN_WIDTH - PLAYER_SIZE) {
    return { valid: false, error: 'Player out of bounds (right)' };
  }

  // Validate boolean fields
  if (typeof playerState.isAttacking !== 'boolean') {
    return { valid: false, error: 'Invalid isAttacking value' };
  }
  if (typeof playerState.isParrying !== 'boolean') {
    return { valid: false, error: 'Invalid isParrying value' };
  }
  if (typeof playerState.facingRight !== 'boolean') {
    return { valid: false, error: 'Invalid facingRight value' };
  }

  // Validate hits (should be non-negative integer)
  if (!Number.isInteger(playerState.hits) || playerState.hits < 0) {
    return { valid: false, error: 'Invalid hits value' };
  }

  // Sanitize and return clean state
  return {
    valid: true,
    sanitizedState: {
      x: playerState.x,
      hits: playerState.hits,
      isAttacking: playerState.isAttacking,
      isParrying: playerState.isParrying,
      cooldown: playerState.cooldown || false,
      isStunned: playerState.isStunned || false,
      facingRight: playerState.facingRight,
    },
  };
};

/**
 * Validate attack
 * @param {string} attackType - The type of attack
 * @returns {Object} - { valid: boolean, error?: string }
 */
const validateAttack = (attackType) => {
  const validTypes = ['light', 'heavy'];
  if (!validTypes.includes(attackType)) {
    return { valid: false, error: `Invalid attack type: ${attackType}` };
  }
  return { valid: true };
};

// Socket.IO connection handling
io.on('connection', (socket) => {
  log('Client connected:', socket.id);

  // Handle room joining
  socket.on('join-room', (roomId) => {
    log('join-room event received:', roomId);

    // Get or create room
    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        id: roomId,
        players: [],
        createdAt: new Date().toISOString(),
      });
      log('Created new room:', roomId);
    }

    const room = rooms.get(roomId);

    // Check if room is full
    if (room.players.length >= 2) {
      log('Room full:', roomId);
      socket.emit('room-full', { roomId });
      return;
    }

    // Add player to room
    const playerNumber = room.players.length + 1;
    room.players.push({
      id: socket.id,
      playerNumber,
      joinedAt: new Date().toISOString(),
    });

    // Join socket room
    socket.join(roomId);

    // Store roomId on socket for cleanup
    socket.roomId = roomId;

    log(`Player ${playerNumber} joined room ${roomId}`);

    // Notify player of successful join
    socket.emit('joined-room', {
      roomId,
      playerNumber,
      opponentId: playerNumber === 1 ? null : room.players[0].id,
    });

    // Notify other player if room is now full
    if (room.players.length === 2) {
      const opponent = room.players.find((p) => p.id !== socket.id);
      if (opponent) {
        io.to(roomId).emit('game-start', {
          roomId,
          player1Id: room.players[0].id,
          player2Id: room.players[1].id,
        });
        log('Game started in room:', roomId);
      }
    }
  });

  // Handle player move
  socket.on('player-move', (data) => {
    const { roomId, playerState } = data;
    log('player-move received:', { roomId, playerState });

    // Validate room exists
    const room = rooms.get(roomId);
    if (!room) {
      log('Room not found:', roomId);
      return;
    }

    // Validate move
    const validation = validateMove(playerState);
    if (!validation.valid) {
      log('Invalid move:', validation.error);
      socket.emit('move-rejected', { error: validation.error });
      return;
    }

    // Broadcast sanitized state to opponent
    socket.to(roomId).emit('opponent-move', {
      playerId: socket.id,
      state: validation.sanitizedState,
    });

    log('Move broadcasted to opponent in room:', roomId);
  });

  // Handle attack
  socket.on('attack', (data) => {
    const { roomId, attackType } = data;
    log('attack received:', { roomId, attackType });

    // Validate room exists
    const room = rooms.get(roomId);
    if (!room) {
      log('Room not found:', roomId);
      return;
    }

    // Validate attack type
    const validation = validateAttack(attackType);
    if (!validation.valid) {
      log('Invalid attack:', validation.error);
      socket.emit('attack-rejected', { error: validation.error });
      return;
    }

    // Broadcast attack to opponent
    socket.to(roomId).emit('opponent-attack', {
      playerId: socket.id,
      attackType,
    });

    log('Attack broadcasted to opponent:', attackType);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    log('Client disconnected:', socket.id);

    // Handle player leaving room
    if (socket.roomId) {
      const room = rooms.get(socket.roomId);
      if (room) {
        const playerIndex = room.players.findIndex((p) => p.id === socket.id);
        if (playerIndex !== -1) {
          const player = room.players[playerIndex];
          room.players.splice(playerIndex, 1);
          log(`Player ${player.playerNumber} left room ${socket.roomId}`);

          // Notify opponent
          socket.to(socket.roomId).emit('opponent-disconnected', {
            playerId: socket.id,
            playerNumber: player.playerNumber,
          });

          // Clean up empty rooms after a delay
          if (room.players.length === 0) {
            setTimeout(() => {
              const currentRoom = rooms.get(socket.roomId);
              if (currentRoom && currentRoom.players.length === 0) {
                rooms.delete(socket.roomId);
                log('Deleted empty room:', socket.roomId);
              }
            }, 30000); // Wait 30 seconds before deleting
          }
        }
      }
    }
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    uptime: process.uptime(),
  });
});

// Room stats endpoint
app.get('/rooms', (req, res) => {
  const roomList = Array.from(rooms.values()).map((room) => ({
    id: room.id,
    playerCount: room.players.length,
    createdAt: room.createdAt,
  }));
  res.json(roomList);
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  log(`Server started on port ${PORT}`);
  log('Ready to accept connections');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  log('SIGTERM received, shutting down...');
  server.close(() => {
    log('Server closed');
    process.exit(0);
  });
});


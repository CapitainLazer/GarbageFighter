import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TextInput,
  Pressable,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'in_game';

interface Room {
  id: string;
  code: string;
  host: string;
  players: number;
  maxPlayers: number;
  status: 'waiting' | 'playing';
}

const MOCK_ROOMS: Room[] = [
  { id: '1', code: 'ABC123', host: 'GarbageKing', players: 1, maxPlayers: 2, status: 'waiting' },
  { id: '2', code: 'XYZ789', host: 'TrashChampion', players: 2, maxPlayers: 2, status: 'playing' },
  { id: '3', code: 'DEF456', host: 'RecyclingPro', players: 1, maxPlayers: 2, status: 'waiting' },
];

export default function MultiplayerScreen() {
  const router = useRouter();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [userCode, setUserCode] = useState('');
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [username, setUsername] = useState('');
  const [isHost, setIsHost] = useState(false);

  const connectToServer = () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    setConnectionStatus('connecting');

    // Simulate connection
    setTimeout(() => {
      setConnectionStatus('connected');
    }, 1500);
  };

  const createRoom = () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newRoom: Room = {
      id: Date.now().toString(),
      code: newCode,
      host: username,
      players: 1,
      maxPlayers: 2,
      status: 'waiting',
    };

    setRooms(prev => [newRoom, ...prev]);
    setUserCode(newCode);
    setIsHost(true);
    Alert.alert('Room Created!', `Your room code: ${newCode}\nShare this with your friend!`);
  };

  const joinRoom = () => {
    if (!userCode.trim()) {
      Alert.alert('Error', 'Please enter a room code');
      return;
    }

    const room = rooms.find(r => r.code === userCode.toUpperCase());

    if (!room) {
      Alert.alert('Error', 'Room not found!');
      return;
    }

    if (room.players >= room.maxPlayers) {
      Alert.alert('Error', 'Room is full!');
      return;
    }

    if (room.status === 'playing') {
      Alert.alert('Error', 'Game already in progress!');
      return;
    }

    setConnectionStatus('in_game');
    router.push({ pathname: '/game', params: { mode: 'online', roomCode: userCode.toUpperCase() } });
  };

  const quickJoin = (room: Room) => {
    if (room.status === 'playing') {
      Alert.alert('Info', 'This game is in progress');
      return;
    }

    setUserCode(room.code);
    Alert.alert('Join Room', `Join ${room.host}'s room?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Join', onPress: () => {
        setConnectionStatus('in_game');
        router.push({ pathname: '/game', params: { mode: 'online', roomCode: room.code } });
      }},
    ]);
  };

  const renderRoomItem = ({ item }: { item: Room }) => (
    <Pressable
      style={styles.roomCard}
      onPress={() => quickJoin(item)}
    >
      <View style={styles.roomInfo}>
        <Text style={styles.roomCode}>{item.code}</Text>
        <Text style={styles.roomHost}>Host: {item.host}</Text>
      </View>
      <View style={styles.roomStatus}>
        <Text style={[
          styles.roomPlayers,
          item.players >= item.maxPlayers && styles.fullRoom,
        ]}>
          {item.players}/{item.maxPlayers} players
        </Text>
        <View style={[
          styles.statusBadge,
          item.status === 'playing' ? styles.playingBadge : styles.waitingBadge,
        ]}>
          <Text style={styles.statusText}>
            {item.status === 'playing' ? '🔴 LIVE' : '🟡 WAITING'}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background dégradé */}
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎮 ONLINE MULTIPLAYER</Text>

        {/* Connection Status */}
        <View style={[
          styles.connectionStatus,
          connectionStatus === 'connected' && styles.connectedStatus,
          connectionStatus === 'in_game' && styles.gameStatus,
        ]}>
          <Text style={styles.statusIcon}>
            {connectionStatus === 'disconnected' ? '🔴' :
             connectionStatus === 'connecting' ? '🟡' :
             connectionStatus === 'connected' ? '🟢' : '🎮'}
          </Text>
          <Text style={styles.statusLabel}>
            {connectionStatus === 'disconnected' ? 'Disconnected' :
             connectionStatus === 'connecting' ? 'Connecting...' :
             connectionStatus === 'connected' ? 'Connected' : 'In Game'}
          </Text>
        </View>
      </View>

      {/* Username Input (when disconnected) */}
      {connectionStatus === 'disconnected' && (
        <View style={styles.connectSection}>
          <Text style={styles.sectionTitle}>Enter Your Nickname</Text>
          <TextInput
            style={styles.usernameInput}
            placeholder="Your username..."
            placeholderTextColor="#888"
            value={username}
            onChangeText={setUsername}
            maxLength={15}
          />
          <Pressable
            style={styles.connectButton}
            onPress={connectToServer}
          >
            <Text style={styles.connectButtonText}>🔗 CONNECT TO SERVER</Text>
          </Pressable>
        </View>
      )}

      {/* Main Menu (when connected) */}
      {connectionStatus === 'connected' && (
        <View style={styles.menuSection}>
          {/* Create Room */}
          <Pressable
            style={styles.mainButton}
            onPress={createRoom}
          >
            <Text style={styles.mainButtonEmoji}>🏠</Text>
            <Text style={styles.mainButtonTitle}>CREATE ROOM</Text>
            <Text style={styles.mainButtonSubtitle}>Start a new game</Text>
          </Pressable>

          {/* Join with Code */}
          <View style={styles.joinSection}>
            <Text style={styles.sectionTitle}>Join with Code</Text>
            <View style={styles.joinRow}>
              <TextInput
                style={styles.codeInput}
                placeholder="ROOM CODE"
                placeholderTextColor="#888"
                value={userCode}
                onChangeText={setUserCode}
                maxLength={6}
                autoCapitalize="characters"
              />
              <Pressable
                style={styles.joinButton}
                onPress={joinRoom}
              >
                <Text style={styles.joinButtonText}>➤ JOIN</Text>
              </Pressable>
            </View>
          </View>

          {/* Available Rooms */}
          <View style={styles.roomsSection}>
            <Text style={styles.sectionTitle}>Available Rooms</Text>
            {rooms.map(room => (
              <Pressable
                key={room.id}
                style={styles.roomCard}
                onPress={() => quickJoin(room)}
              >
                <View style={styles.roomInfo}>
                  <Text style={styles.roomCode}>{room.code}</Text>
                  <Text style={styles.roomHost}>{room.host}</Text>
                </View>
                <View style={styles.roomStatus}>
                  <Text style={styles.roomPlayers}>
                    {room.players}/{room.maxPlayers}
                  </Text>
                  <View style={[
                    styles.statusBadge,
                    room.status === 'playing' ? styles.playingBadge : styles.waitingBadge,
                  ]}>
                    <Text style={styles.statusText}>
                      {room.status === 'playing' ? 'LIVE' : 'WAIT'}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* In Game Overlay */}
      {connectionStatus === 'in_game' && (
        <View style={styles.inGameOverlay}>
          <Text style={styles.inGameTitle}>🎮 IN ONLINE GAME</Text>
          <Text style={styles.inGameSubtitle}>Room: {userCode}</Text>
          <Pressable
            style={styles.leaveButton}
            onPress={() => setConnectionStatus('connected')}
          >
            <Text style={styles.leaveButtonText}>← BACK TO LOBBY</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

// Hide the native header for this route (we render a custom header)
export const options = {
  headerShown: false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  header: {
    paddingTop: 10,
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: IS_PHONE ? 20 : 26,
    fontWeight: '900',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignSelf: 'center',
    gap: 8,
  },
  connectedStatus: {
    backgroundColor: 'rgba(39, 174, 96, 0.3)',
  },
  gameStatus: {
    backgroundColor: 'rgba(52, 152, 219, 0.3)',
  },
  statusIcon: {
    fontSize: 14,
  },
  statusLabel: {
    fontSize: 13,
    color: '#FFF',
    fontWeight: '600',
  },
  connectSection: {
    padding: 20,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    color: '#888',
    fontWeight: '600',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  usernameInput: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 15,
    fontSize: 16,
    color: '#FFF',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    textAlign: 'center',
    marginBottom: 15,
  },
  connectButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#229954',
  },
  connectButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  menuSection: {
    flex: 1,
    padding: 15,
  },
  mainButton: {
    backgroundColor: 'rgba(233, 69, 96, 0.3)',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#e94560',
    marginBottom: 20,
  },
  mainButtonEmoji: {
    fontSize: 40,
    marginBottom: 10,
  },
  mainButtonTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
  },
  mainButtonSubtitle: {
    fontSize: 13,
    color: '#AAA',
    marginTop: 5,
  },
  joinSection: {
    marginBottom: 20,
  },
  joinRow: {
    flexDirection: 'row',
    gap: 10,
  },
  codeInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 18,
    color: '#FFF',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    textAlign: 'center',
    fontWeight: 'bold',
    letterSpacing: 3,
  },
  joinButton: {
    backgroundColor: '#3498DB',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#2980B9',
  },
  joinButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  roomsSection: {
    flex: 1,
  },
  roomCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  roomInfo: {
    flex: 1,
  },
  roomCode: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F39C12',
    letterSpacing: 3,
  },
  roomHost: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  roomStatus: {
    alignItems: 'flex-end',
    gap: 5,
  },
  roomPlayers: {
    fontSize: 12,
    color: '#27AE60',
    fontWeight: '600',
  },
  fullRoom: {
    color: '#e74c3c',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  playingBadge: {
    backgroundColor: 'rgba(231, 76, 60, 0.3)',
  },
  waitingBadge: {
    backgroundColor: 'rgba(241, 196, 15, 0.3)',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFF',
  },
  inGameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  inGameTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 10,
  },
  inGameSubtitle: {
    fontSize: 18,
    color: '#F39C12',
    marginBottom: 30,
  },
  leaveButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#c0392b',
  },
  leaveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
});

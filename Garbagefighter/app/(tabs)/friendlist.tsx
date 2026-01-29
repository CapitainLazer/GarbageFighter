import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  FlatList,
  Pressable,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../utils/supabase';
import { v4 as uuidv4 } from 'uuid';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

interface Friend {
  id: string;
  name: string;
  status: 'online' | 'offline' | 'in_game';
  lastSeen?: string;
  avatar?: string;
}

const MOCK_FRIENDS: Friend[] = [
  { id: '1', name: 'GarbageKing', status: 'online', avatar: '👑' },
  { id: '2', name: 'TrashChampion', status: 'in_game', avatar: '🏆' },
  { id: '3', name: 'RecyclingPro', status: 'offline', lastSeen: '2h ago', avatar: '♻️' },
  { id: '4', name: 'DumpsterDiver', status: 'online', avatar: '🚀' },
  { id: '5', name: 'ScrapMaster', status: 'offline', lastSeen: '1d ago', avatar: '🔧' },
  { id: '6', name: 'WasteWarrior', status: 'online', avatar: '⚔️' },
  { id: '7', name: 'EcoFighter', status: 'in_game', avatar: '🌱' },
];

export default function FriendListScreen() {
  const [friends, setFriends] = useState<Friend[]>(MOCK_FRIENDS);
  const [newFriendName, setNewFriendName] = useState('');
  const [userId, setUserId] = useState<string>('');

  // Chat state
  const [chatVisible, setChatVisible] = useState(false);
  const [activeFriend, setActiveFriend] = useState<Friend | null>(null);
  const [messages, setMessages] = useState<Array<{ id: string; from: string; to: string; text: string; created_at: string }>>([]);
  const [messageText, setMessageText] = useState('');
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const loadUserId = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('gf_user_id');
      if (stored) {
        setUserId(stored);
        return stored;
      }
      const id = uuidv4();
      await AsyncStorage.setItem('gf_user_id', id);
      setUserId(id);
      return id;
    } catch (err) {
      console.warn('Failed to load user id', err);
      const id = uuidv4();
      setUserId(id);
      return id;
    }
  }, []);

  const persistFriendsLocal = async (list: Friend[]) => {
    try {
      await AsyncStorage.setItem('gf_friends', JSON.stringify(list));
    } catch (err) {
      console.warn('Failed to persist friends locally', err);
    }
  };

  const loadFriends = useCallback(async () => {
    const uid = await loadUserId();
    // Try Supabase first
    try {
      const { data, error }: any = await supabase.from('friends').select('*').eq('owner_id', uid);
      if (!error && data) {
        setFriends(data);
        return;
      }
    } catch (err) {
      // fallback to local
    }

    // Local fallback
    try {
      const raw = await AsyncStorage.getItem('gf_friends');
      if (raw) {
        setFriends(JSON.parse(raw));
      }
    } catch (err) {
      console.warn('Failed to load local friends', err);
    }
  }, [loadUserId]);

  useEffect(() => { loadFriends(); }, [loadFriends]);

  const addFriendLocal = async (friend: Friend) => {
    const next = [friend, ...friends];
    setFriends(next);
    await persistFriendsLocal(next);
  };

  const addFriend = async () => {
    const name = newFriendName.trim();
    if (!name) return Alert.alert('Name required', 'Please enter a friend name');
    const id = uuidv4();
    const friend: Friend = { id, name, status: 'offline', avatar: '👤' };

    try {
      const uid = userId || (await loadUserId());
      const { data, error }: any = await supabase.from('friends').insert({ id, owner_id: uid, name, status: 'offline', avatar: friend.avatar });
      if (error) throw error;
      setNewFriendName('');
      // refresh list
      await loadFriends();
      return;
    } catch (err) {
      // fallback to local
      await addFriendLocal(friend);
      setNewFriendName('');
      return;
    }
  };

  const loadMessages = async (friendId: string) => {
    try {
      const uid = userId || (await loadUserId());
      const { data, error }: any = await supabase
        .from('messages')
        .select('*')
        .or(`and(from_id.eq.${uid},to_id.eq.${friendId}),and(from_id.eq.${friendId},to_id.eq.${uid})`)
        .order('created_at', { ascending: true });
      if (!error && data) {
        setMessages(data);
        return;
      }
    } catch (err) {
      // load from local
    }

    // local fallback
    try {
      const raw = await AsyncStorage.getItem(`gf_messages_${friendId}`);
      if (raw) setMessages(JSON.parse(raw));
    } catch (err) {
      console.warn('Failed to load local messages', err);
    }
  };

  const persistMessagesLocal = async (friendId: string, msgs: any[]) => {
    try { await AsyncStorage.setItem(`gf_messages_${friendId}`, JSON.stringify(msgs)); } catch (e) { }
  };

  const sendMessage = async (text: string) => {
    if (!activeFriend) return;
    const uid = userId || (await loadUserId());
    const msg = { id: uuidv4(), from: uid, to: activeFriend.id, text, created_at: new Date().toISOString() };
    try {
      const { data, error }: any = await supabase.from('messages').insert(msg);
      if (error) throw error;
      setMessages(prev => [...prev, msg]);
      await persistMessagesLocal(activeFriend.id, [...messagesRef.current, msg]);
      setMessageText('');
      return;
    } catch (err) {
      // fallback local
      const next = [...messagesRef.current, msg];
      setMessages(next);
      await persistMessagesLocal(activeFriend.id, next);
      setMessageText('');
      return;
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#27AE60';
      case 'in_game': return '#F39C12';
      case 'offline': return '#95A5A6';
      default: return '#95A5A6';
    }
  };

  const handleFriendPress = (friend: Friend) => {
    if (friend.status === 'online') {
      Alert.alert(
        'Invite to Game',
        `Send a game invitation to ${friend.name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Invite', onPress: () => Alert.alert('Invitation Sent!', `Game invitation sent to ${friend.name}`) },
        ]
      );
    } else if (friend.status === 'in_game') {
      Alert.alert('Friend Busy', `${friend.name} is currently in a game.`);
    } else {
      Alert.alert('Friend Offline', `${friend.name} is offline. Last seen: ${friend.lastSeen}`);
    }
  };

  const renderFriendItem = ({ item }: { item: Friend }) => (
    <Pressable
      style={styles.friendItem}
      onPress={() => handleFriendPress(item)}
      accessibilityLabel={`Friend ${item.name}, status ${item.status}`}
      accessibilityHint="Tap to interact with friend"
    >
      <View style={styles.friendAvatar}>
        <Text style={styles.avatarText}>{item.avatar || '👤'}</Text>
      </View>

      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.name}</Text>
        <View style={styles.statusContainer}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
          <Text style={styles.friendStatus}>
            {item.status === 'online' ? 'Online' :
             item.status === 'in_game' ? 'In Game' :
             `Offline ${item.lastSeen ? `• ${item.lastSeen}` : ''}`}
          </Text>
        </View>
      </View>

      <View style={styles.actionContainer}>
        {item.status === 'online' && (
          <Pressable
            style={styles.inviteButton}
            onPress={() => handleFriendPress(item)}
            accessibilityLabel={`Invite ${item.name} to game`}
          >
            <Text style={styles.inviteButtonText}>🎮</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );

  const onlineFriends = friends.filter(f => f.status === 'online').length;
  const totalFriends = friends.length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      />

      <View style={styles.addContainer}>
        <TextInput
          value={newFriendName}
          onChangeText={setNewFriendName}
          placeholder="Add friend by name"
          placeholderTextColor="#999"
          style={styles.addInput}
        />
        <Pressable style={styles.addButton} onPress={addFriend} accessibilityLabel="Add friend">
          <Text style={styles.addButtonText}>Add</Text>
        </Pressable>
      </View>

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>👥 Friends</Text>
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              {onlineFriends}/{totalFriends} online
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        data={friends}
        renderItem={renderFriendItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>🤝 No friends yet</Text>
            <Text style={styles.emptySubtext}>Add friends to start playing together!</Text>
          </View>
        }
      />

      {/* Chat Modal */}
      <Modal visible={chatVisible} animationType="slide" onRequestClose={() => setChatVisible(false)}>
        <SafeAreaView style={styles.chatContainer}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatTitle}>{activeFriend?.name}</Text>
            <Pressable onPress={() => setChatVisible(false)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <FlatList
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <View style={[styles.chatBubble, item.from === userId ? styles.chatBubbleRight : styles.chatBubbleLeft]}>
                <Text style={styles.chatText}>{item.text}</Text>
                <Text style={styles.chatTime}>{new Date(item.created_at).toLocaleTimeString()}</Text>
              </View>
            )}
          />

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.chatInputRow}>
              <TextInput
                value={messageText}
                onChangeText={setMessageText}
                placeholder="Type a message"
                placeholderTextColor="#999"
                style={styles.messageInput}
              />
              <Pressable style={styles.sendButton} onPress={() => sendMessage(messageText)}>
                <Text style={styles.sendText}>Send</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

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
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: IS_PHONE ? 18 : 22,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  listContainer: {
    padding: 15,
  },
  friendItem: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  friendInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  friendName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  friendStatus: {
    fontSize: 12,
    color: '#AAA',
  },
  friendAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 20 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  actionContainer: { marginLeft: 8 },
  inviteButton: { backgroundColor: 'rgba(255,255,255,0.04)', padding: 8, borderRadius: 8 },
  inviteButtonText: { color: '#FFF', fontWeight: '700' },
  headerContent: { alignItems: 'center' },
  statsContainer: { marginTop: 6 },
  statsText: { color: '#BBB' },
  emptyContainer: { alignItems: 'center', paddingTop: 40 },
  emptyText: { fontSize: 18, color: '#FFF', marginBottom: 6 },
  emptySubtext: { color: '#AAA' },
  addContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 8,
  },
  addInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    paddingHorizontal: 12,
    color: '#FFF',
    height: 44,
  },
  addButton: {
    marginLeft: 8,
    backgroundColor: '#27AE60',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addButtonText: { color: '#FFF', fontWeight: '700' },
  chatContainer: { flex: 1, backgroundColor: '#0b0f1a' },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, alignItems: 'center' },
  chatTitle: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  closeText: { color: '#AAA' },
  chatBubble: { margin: 8, padding: 10, borderRadius: 8, maxWidth: '75%' },
  chatBubbleLeft: { backgroundColor: 'rgba(255,255,255,0.08)', alignSelf: 'flex-start' },
  chatBubbleRight: { backgroundColor: '#27AE60', alignSelf: 'flex-end' },
  chatText: { color: '#FFF' },
  chatTime: { color: '#CCC', fontSize: 10, marginTop: 4 },
  chatInputRow: { flexDirection: 'row', padding: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.03)' },
  messageInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 8, paddingHorizontal: 12, color: '#FFF', height: 44 },
  sendButton: { marginLeft: 8, backgroundColor: '#2980B9', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  sendText: { color: '#FFF', fontWeight: '700' },
});

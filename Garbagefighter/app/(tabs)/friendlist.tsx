import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  StatusBar,
  FlatList,
  Pressable,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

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
});

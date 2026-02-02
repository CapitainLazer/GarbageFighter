import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TextInput,
  Pressable,
  FlatList,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: Date;
  isOwn: boolean;
  channel: 'global' | string; // 'global' or user id for DM
}

interface User {
  id: string;
  name: string;
  status: 'online' | 'away' | 'offline';
}

const MOCK_USERS: User[] = [
  { id: '1', name: 'GarbageKing', status: 'online' },
  { id: '2', name: 'TrashChampion', status: 'online' },
  { id: '3', name: 'RecyclingPro', status: 'away' },
  { id: '4', name: 'DumpsterDiver', status: 'online' },
  { id: '5', name: 'ScrapMaster', status: 'offline' },
];

const MOCK_MESSAGES: Message[] = [
  { id: '1', text: 'Hey anyone up for a fight?', sender: 'GarbageKing', timestamp: new Date(Date.now() - 300000), isOwn: false, channel: 'global' },
  { id: '2', text: 'I\'m ready! Join my room: ABC123', sender: 'TrashChampion', timestamp: new Date(Date.now() - 240000), isOwn: false, channel: 'global' },
  { id: '3', text: 'Nice! Coming now', sender: 'RecyclingPro', timestamp: new Date(Date.now() - 180000), isOwn: false, channel: 'global' },
  { id: '4', text: 'GG everyone! 🔥', sender: 'ScrapMaster', timestamp: new Date(Date.now() - 60000), isOwn: false, channel: 'global' },
];

export default function OnlineScreen() {
  const router = useRouter();
  const [allMessages, setAllMessages] = useState<Message[]>(MOCK_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [username] = useState('You');
  const flatListRef = useRef<FlatList>(null);
  const [showOnlinePlayers, setShowOnlinePlayers] = useState(true);
  const [playersAnimation] = useState(new Animated.Value(1));
  
  // New state for messaging modes
  const [activeChannel, setActiveChannel] = useState<'global' | string>('global');
  const [showUserModal, setShowUserModal] = useState(false);

  const onlineUsers = MOCK_USERS.filter(u => u.status === 'online').length;

  // Filter messages by active channel
  const messages = allMessages.filter(msg => msg.channel === activeChannel);

  // Get unread DM count per user
  const getDMCount = (userId: string) => {
    return allMessages.filter(msg => msg.channel === userId && !msg.isOwn).length;
  };

  const sendMessage = () => {
    if (inputText.trim() === '') return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: username,
      timestamp: new Date(),
      isOwn: true,
      channel: activeChannel,
    };

    setAllMessages(prev => [...prev, newMessage]);
    setInputText('');

    // Scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const toggleOnlinePlayers = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(playersAnimation, {
      toValue: showOnlinePlayers ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
    setShowOnlinePlayers(!showOnlinePlayers);
  };

  const openDM = (user: User) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveChannel(user.id);
    setShowUserModal(false);
  };

  const switchToGlobal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveChannel('global');
  };

  const getChannelName = () => {
    if (activeChannel === 'global') return '🌍 Global Chat';
    const user = MOCK_USERS.find(u => u.id === activeChannel);
    return `💬 DM with ${user?.name || 'Unknown'}`;
  };

  const handleBackPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // If there are new messages in conversation, ask for confirmation
    if (messages.length > MOCK_MESSAGES.filter(m => m.channel === activeChannel).length) {
      Alert.alert(
        '📤 Leave Chat?',
        'You have unsent messages in this conversation. Are you sure you want to leave?',
        [
          { 
            text: 'Stay', 
            style: 'cancel',
            onPress: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            },
          },
        ]
      );
    } else {
      router.back();
    }
  };

  const renderMessageItem = ({ item }: { item: Message }) => (
    <View style={[
      styles.messageContainer,
      item.isOwn ? styles.messageOwn : styles.messageOther,
    ]}>
      {!item.isOwn && (
        <Text style={styles.messageSender}>{item.sender}</Text>
      )}
      <Text style={styles.messageText}>{item.text}</Text>
      <Text style={styles.messageTime}>{formatTime(item.timestamp)}</Text>
    </View>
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
        <View style={styles.headerTop}>
          <Pressable 
            onPress={handleBackPress}
            style={styles.backButton}
            accessibilityLabel="Go back"
            accessibilityHint="Return to previous screen"
            accessibilityRole="button"
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>
          
          <View style={styles.channelInfo}>
            <Text style={styles.headerTitle}>{getChannelName()}</Text>
            {activeChannel !== 'global' && (
              <Pressable onPress={switchToGlobal} style={styles.backToGlobalBtn}>
                <Text style={styles.backToGlobalText}>← Back to Global</Text>
              </Pressable>
            )}
          </View>
          
          <Pressable
            style={styles.toggleButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowUserModal(true);
            }}
            accessibilityLabel="Open users list"
            accessibilityRole="button"
          >
            <Text style={styles.toggleIcon}>👥</Text>
          </Pressable>
        </View>
        <Text style={styles.headerSubtitle}>
          {activeChannel === 'global' ? 'Connect with players worldwide' : 'Private conversation'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Online Users Bar - Collapsible */}
        <Animated.View style={{
          opacity: playersAnimation,
          height: playersAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 65],
          }),
          overflow: 'hidden',
        }}>
          <View style={styles.usersBar}>
            <Text style={styles.usersTitle}>Online Players ({onlineUsers}):</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {MOCK_USERS.map(user => (
                <Pressable key={user.id} onPress={() => openDM(user)} style={styles.userChip}>
                  <Text style={styles.userEmoji}>
                    {user.status === 'online' ? '🟢' : user.status === 'away' ? '🟡' : '🔴'}
                  </Text>
                  <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
                  {getDMCount(user.id) > 0 && (
                    <View style={styles.dmBadge}>
                      <Text style={styles.dmBadgeText}>{getDMCount(user.id)}</Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Animated.View>

        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessageItem}
          keyExtractor={item => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* Input Box */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type your message..."
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
            multiline
            maxLength={200}
          />
          <Pressable
            style={[
              styles.sendButton,
              inputText.trim() === '' && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={inputText.trim() === ''}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* User Selection Modal */}
      <Modal
        visible={showUserModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowUserModal(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setShowUserModal(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select User</Text>
            {MOCK_USERS.map(user => (
              <Pressable
                key={user.id}
                onPress={() => openDM(user)}
                style={[
                  styles.modalOption,
                  activeChannel === user.id && styles.modalOptionActive
                ]}
              >
                <Text style={styles.modalOptionEmoji}>
                  {user.status === 'online' ? '🟢' : user.status === 'away' ? '🟡' : '🔴'}
                </Text>
                <Text style={styles.modalOptionText}>{user.name}</Text>
                {getDMCount(user.id) > 0 && (
                  <View style={styles.dmBadge}>
                    <Text style={styles.dmBadgeText}>{getDMCount(user.id)}</Text>
                  </View>
                )}
                {activeChannel === user.id && (
                  <Text style={styles.modalOptionCheck}>✓</Text>
                )}
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                switchToGlobal();
                setShowUserModal(false);
              }}
              style={[
                styles.modalOption,
                activeChannel === 'global' && styles.modalOptionActive
              ]}
            >
              <Text style={styles.modalOptionEmoji}>🌍</Text>
              <Text style={styles.modalOptionText}>Global Chat</Text>
              {activeChannel === 'global' && (
                <Text style={styles.modalOptionCheck}>✓</Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  header: {
    padding: IS_PHONE ? 12 : 16,
    paddingTop: IS_PHONE ? 8 : 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    minWidth: 75,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  backButtonText: {
    fontSize: 15,
    color: '#FFF',
    fontWeight: '600',
    textAlign: 'center',
  },
  channelInfo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: IS_PHONE ? 14 : 16,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  backToGlobalBtn: {
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
  },
  backToGlobalText: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '500',
  },
  headerSubtitle: {
    fontSize: IS_PHONE ? 11 : 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    textAlign: 'center',
  },
  toggleButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
  },
  toggleIcon: {
    fontSize: 20,
  },
  content: {
    flex: 1,
  },
  usersBar: {
    paddingVertical: 10,
    paddingHorizontal: IS_PHONE ? 12 : 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  usersTitle: {
    fontSize: IS_PHONE ? 12 : 13,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
    fontWeight: '600',
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  userEmoji: {
    fontSize: 12,
  },
  userName: {
    color: '#FFF',
    fontSize: IS_PHONE ? 12 : 13,
    fontWeight: '500',
    maxWidth: 100,
  },
  dmBadge: {
    backgroundColor: '#E53935',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
    marginLeft: 4,
  },
  dmBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: IS_PHONE ? 12 : 16,
    paddingBottom: 20,
  },
  messageContainer: {
    marginBottom: 12,
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
  },
  messageOther: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderBottomLeftRadius: 4,
  },
  messageOwn: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(76, 175, 80, 0.3)',
    borderBottomRightRadius: 4,
  },
  messageSender: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 4,
    fontWeight: '600',
  },
  messageText: {
    fontSize: IS_PHONE ? 14 : 15,
    color: '#FFF',
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 4,
    textAlign: 'right',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: IS_PHONE ? 12 : 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#FFF',
    fontSize: IS_PHONE ? 14 : 15,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: 'rgba(76, 175, 80, 0.3)',
  },
  sendButtonText: {
    color: '#FFF',
    fontSize: IS_PHONE ? 14 : 15,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    maxWidth: 400,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 8,
    gap: 10,
  },
  modalOptionActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.4)',
  },
  modalOptionEmoji: {
    fontSize: 16,
  },
  modalOptionText: {
    flex: 1,
    fontSize: 15,
    color: '#FFF',
    fontWeight: '500',
  },
  modalOptionCheck: {
    fontSize: 18,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
});

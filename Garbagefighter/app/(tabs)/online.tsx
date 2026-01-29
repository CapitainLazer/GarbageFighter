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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: Date;
  isOwn: boolean;
}

const MOCK_USERS = [
  { id: '1', name: 'GarbageKing', status: 'online' },
  { id: '2', name: 'TrashChampion', status: 'online' },
  { id: '3', name: 'RecyclingPro', status: 'away' },
  { id: '4', name: 'DumpsterDiver', status: 'online' },
  { id: '5', name: 'ScrapMaster', status: 'offline' },
];

const MOCK_MESSAGES: Message[] = [
  { id: '1', text: 'Hey anyone up for a fight?', sender: 'GarbageKing', timestamp: new Date(Date.now() - 300000), isOwn: false },
  { id: '2', text: 'I\'m ready! Join my room: ABC123', sender: 'TrashChampion', timestamp: new Date(Date.now() - 240000), isOwn: false },
  { id: '3', text: 'Nice! Coming now', sender: 'RecyclingPro', timestamp: new Date(Date.now() - 180000), isOwn: false },
  { id: '4', text: 'GG everyone! 🔥', sender: 'ScrapMaster', timestamp: new Date(Date.now() - 60000), isOwn: false },
];

export default function OnlineScreen() {
  const [messages, setMessages] = useState<Message[]>(MOCK_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [username] = useState('You');
  const flatListRef = useRef<FlatList>(null);
  const [showOnlinePlayers, setShowOnlinePlayers] = useState(true);
  const [playersAnimation] = useState(new Animated.Value(1));

  const onlineUsers = MOCK_USERS.filter(u => u.status === 'online').length;

  const sendMessage = () => {
    if (inputText.trim() === '') return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: username,
      timestamp: new Date(),
      isOwn: true,
    };

    setMessages(prev => [...prev, newMessage]);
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
    Animated.timing(playersAnimation, {
      toValue: showOnlinePlayers ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
    setShowOnlinePlayers(!showOnlinePlayers);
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
          <Text style={styles.headerTitle}>💬 Chat Room</Text>
          <Pressable
            style={styles.toggleButton}
            onPress={toggleOnlinePlayers}
            accessibilityLabel={showOnlinePlayers ? 'Hide online players' : 'Show online players'}
          >
            <Animated.View style={{
              transform: [{
                rotate: playersAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['90deg', '0deg'],
                }),
              }],
            }}>
              <Text style={styles.toggleIcon}>{showOnlinePlayers ? '👁️' : '👁️‍🗨️'}</Text>
            </Animated.View>
          </Pressable>
        </View>
        <Text style={styles.headerSubtitle}>Connect with players worldwide</Text>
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
                <View key={user.id} style={styles.userChip}>
                  <Text style={styles.userEmoji}>
                    {user.status === 'online' ? '🟢' : user.status === 'away' ? '🟡' : '🔴'}
                  </Text>
                  <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
                </View>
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
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={true}
        />

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            placeholderTextColor="#888"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={sendMessage}
            multiline={false}
          />
          <Pressable
            style={styles.sendButton}
            onPress={sendMessage}
          >
            <Text style={styles.sendButtonText}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Helper ScrollView component
function ScrollView({
  children,
  horizontal,
  showsHorizontalScrollIndicator
}: {
  children: React.ReactNode;
  horizontal?: boolean;
  showsHorizontalScrollIndicator?: boolean;
}) {
  const { FlatList } = require('react-native');
  return (
    <FlatList
      horizontal={horizontal}
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
      data={Array.isArray(children) ? children.filter((c: any) => c?.key) : []}
      renderItem={null}
      ListHeaderComponent={<>{children}</>}
      contentContainerStyle={{ flexDirection: horizontal ? 'row' : 'column', gap: 8 }}
      scrollEnabled={!!horizontal}
      style={{ flex: horizontal ? 0 : 1 }}
    />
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
    paddingTop: 5,
    paddingHorizontal: 10,
    paddingBottom: 5,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: IS_PHONE ? 16 : 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#AAA',
    marginTop: 4,
  },
  onlineBadge: {
    backgroundColor: 'rgba(39, 174, 96, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  onlineText: {
    fontSize: 11,
    color: '#27AE60',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  usersBar: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  usersTitle: {
    fontSize: 11,
    color: '#888',
    marginBottom: 8,
    fontWeight: '600',
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginRight: 8,
  },
  userEmoji: {
    fontSize: 12,
    marginRight: 5,
  },
  userName: {
    fontSize: 12,
    color: '#DDD',
    maxWidth: 80,
  },
  messagesList: {
    padding: 15,
    gap: 10,
  },
  messageContainer: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  messageOwn: {
    alignSelf: 'flex-end',
    backgroundColor: '#3498DB',
    borderBottomRightRadius: 4,
  },
  messageOther: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderBottomLeftRadius: 4,
  },
  messageSender: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#F39C12',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#FFF',
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.4)',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 14,
    color: '#FFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#27AE60',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#229954',
  },
  sendButtonText: {
    fontSize: 20,
    color: '#FFF',
  },
  toggleButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  toggleIcon: {
    fontSize: 18,
  },
});


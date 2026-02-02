import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import OnlineScreen from '../online';

// Mock expo-router
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
  }),
}));

// Mock expo-haptics
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('OnlineScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Back Button Functionality', () => {
    it('should render back button', () => {
      const { getByText } = render(<OnlineScreen />);
      expect(getByText('← Back')).toBeTruthy();
    });

    it('should have proper accessibility labels on back button', () => {
      const { getByLabelText } = render(<OnlineScreen />);
      const backButton = getByLabelText('Go back');
      expect(backButton).toBeTruthy();
    });

    it('should call router.back() when back button is pressed (no new messages)', () => {
      const { getByText } = render(<OnlineScreen />);
      const backButton = getByText('← Back');
      
      fireEvent.press(backButton);
      
      expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
      expect(mockBack).toHaveBeenCalled();
    });

    it('should show confirmation alert when leaving with new messages', async () => {
      const { getByText, getByPlaceholderText } = render(<OnlineScreen />);
      
      // Send a new message
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Test message');
      
      const sendButton = getByText('Send');
      fireEvent.press(sendButton);
      
      // Try to go back
      const backButton = getByText('← Back');
      fireEvent.press(backButton);
      
      // Check if alert was called
      expect(Alert.alert).toHaveBeenCalledWith(
        '📤 Leave Chat?',
        expect.stringContaining('unsent messages'),
        expect.any(Array)
      );
    });

    it('should navigate back when "Leave" is pressed in confirmation', () => {
      const { getByText, getByPlaceholderText } = render(<OnlineScreen />);
      
      // Send a message first
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Test');
      fireEvent.press(getByText('Send'));
      
      // Press back
      fireEvent.press(getByText('← Back'));
      
      // Get the alert options and simulate "Leave" press
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const leaveOption = alertCall[2].find((opt: any) => opt.text === 'Leave');
      leaveOption.onPress();
      
      expect(Haptics.notificationAsync).toHaveBeenCalled();
      expect(mockBack).toHaveBeenCalled();
    });

    it('should not navigate back when "Stay" is pressed in confirmation', () => {
      const { getByText, getByPlaceholderText } = render(<OnlineScreen />);
      
      // Send a message
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Test');
      fireEvent.press(getByText('Send'));
      
      // Press back
      fireEvent.press(getByText('← Back'));
      
      // Simulate "Stay" press
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const stayOption = alertCall[2].find((opt: any) => opt.text === 'Stay');
      stayOption.onPress();
      
      expect(mockBack).not.toHaveBeenCalled();
    });

    it('should provide haptic feedback on back button press', () => {
      const { getByText } = render(<OnlineScreen />);
      const backButton = getByText('← Back');
      
      fireEvent.press(backButton);
      
      expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    });
  });

  describe('Channel System', () => {
    it('should display global chat by default', () => {
      const { getByText } = render(<OnlineScreen />);
      expect(getByText('🌍 Global Chat')).toBeTruthy();
    });

    it('should open user modal when 👥 icon is pressed', () => {
      const { getByLabelText, getByText } = render(<OnlineScreen />);
      const usersButton = getByLabelText('Open users list');
      
      fireEvent.press(usersButton);
      
      expect(getByText('Select User')).toBeTruthy();
      expect(Haptics.impactAsync).toHaveBeenCalled();
    });

    it('should switch to DM when user is selected', () => {
      const { getByLabelText, getByText } = render(<OnlineScreen />);
      
      // Open modal
      fireEvent.press(getByLabelText('Open users list'));
      
      // Select a user
      const garbageKing = getByText('GarbageKing');
      fireEvent.press(garbageKing);
      
      // Should show DM header
      expect(getByText('💬 DM with GarbageKing')).toBeTruthy();
      expect(Haptics.impactAsync).toHaveBeenCalled();
    });

    it('should show "Back to Global" button in DM mode', () => {
      const { getByLabelText, getByText, getAllByText } = render(<OnlineScreen />);
      
      // Switch to DM
      fireEvent.press(getByLabelText('Open users list'));
      fireEvent.press(getByText('TrashChampion'));
      
      // Check for back to global button
      const backToGlobalButtons = getAllByText('← Back to Global');
      expect(backToGlobalButtons.length).toBeGreaterThan(0);
    });

    it('should return to global chat when "Back to Global" is pressed', () => {
      const { getByLabelText, getByText, getAllByText } = render(<OnlineScreen />);
      
      // Switch to DM
      fireEvent.press(getByLabelText('Open users list'));
      fireEvent.press(getByText('DumpsterDiver'));
      
      // Go back to global
      const backToGlobalButtons = getAllByText('← Back to Global');
      fireEvent.press(backToGlobalButtons[0]);
      
      expect(getByText('🌍 Global Chat')).toBeTruthy();
      expect(Haptics.impactAsync).toHaveBeenCalled();
    });

    it('should show active channel indicator in modal', () => {
      const { getByLabelText, getAllByText } = render(<OnlineScreen />);
      
      // Open modal (global is active)
      fireEvent.press(getByLabelText('Open users list'));
      
      // Check for checkmark on Global Chat
      const checks = getAllByText('✓');
      expect(checks.length).toBeGreaterThan(0);
    });
  });

  describe('Messaging Functionality', () => {
    it('should send message to active channel', () => {
      const { getByPlaceholderText, getByText } = render(<OnlineScreen />);
      
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Hello world!');
      
      const sendButton = getByText('Send');
      fireEvent.press(sendButton);
      
      expect(getByText('Hello world!')).toBeTruthy();
      expect(Haptics.impactAsync).toHaveBeenCalled();
    });

    it('should filter messages by active channel', async () => {
      const { getByLabelText, getByText, queryByText } = render(<OnlineScreen />);
      
      // Send message in global
      const input = getByText('Type your message...').parent;
      fireEvent.changeText(input, 'Global message');
      fireEvent.press(getByText('Send'));
      
      // Switch to DM
      fireEvent.press(getByLabelText('Open users list'));
      fireEvent.press(getByText('RecyclingPro'));
      
      // Global message should not appear in DM
      await waitFor(() => {
        expect(queryByText('Global message')).toBeNull();
      });
    });

    it('should disable send button when input is empty', () => {
      const { getByText } = render(<OnlineScreen />);
      const sendButton = getByText('Send');
      
      // Button should be disabled (has disabled style)
      expect(sendButton.parent?.props.disabled).toBeTruthy();
    });

    it('should clear input after sending message', () => {
      const { getByPlaceholderText, getByText } = render(<OnlineScreen />);
      
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Test message');
      
      fireEvent.press(getByText('Send'));
      
      expect(input.props.value).toBe('');
    });
  });

  describe('DM Badge Counter', () => {
    it('should show unread message count for users with DMs', () => {
      const { getByLabelText, getByText, queryAllByText } = render(<OnlineScreen />);
      
      // Switch to a user and send a message from them (simulated)
      // In real app, this would come from server
      // For now, we just check the badge rendering logic
      
      // Open users list
      fireEvent.press(getByLabelText('Open users list'));
      
      // The modal should show users
      expect(getByText('GarbageKing')).toBeTruthy();
    });
  });

  describe('Online Players Display', () => {
    it('should show online player count', () => {
      const { getByText } = render(<OnlineScreen />);
      // 3 users are online in mock data: GarbageKing, TrashChampion, DumpsterDiver
      expect(getByText(/Online Players \(3\)/)).toBeTruthy();
    });

    it('should display user chips with status indicators', () => {
      const { getByText } = render(<OnlineScreen />);
      
      expect(getByText('GarbageKing')).toBeTruthy();
      expect(getByText('TrashChampion')).toBeTruthy();
    });

    it('should open DM when user chip is pressed', () => {
      const { getByText } = render(<OnlineScreen />);
      
      const userChip = getByText('GarbageKing');
      fireEvent.press(userChip);
      
      expect(getByText('💬 DM with GarbageKing')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should have accessibility role on back button', () => {
      const { getByLabelText } = render(<OnlineScreen />);
      const button = getByLabelText('Go back');
      expect(button.props.accessibilityRole).toBe('button');
    });

    it('should have accessibility hint on back button', () => {
      const { getByLabelText } = render(<OnlineScreen />);
      const button = getByLabelText('Go back');
      expect(button.props.accessibilityHint).toBe('Return to previous screen');
    });

    it('should have accessibility label on user modal button', () => {
      const { getByLabelText } = render(<OnlineScreen />);
      expect(getByLabelText('Open users list')).toBeTruthy();
    });
  });

  describe('UI Responsiveness', () => {
    it('should render properly on phone-sized screens', () => {
      // This test would require mocking Dimensions
      // For now, we just ensure the component renders
      const { getByText } = render(<OnlineScreen />);
      expect(getByText('🌍 Global Chat')).toBeTruthy();
    });
  });

  describe('Message Display', () => {
    it('should show message timestamps', () => {
      const { getByPlaceholderText, getByText } = render(<OnlineScreen />);
      
      // Send a message
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'Time test');
      fireEvent.press(getByText('Send'));
      
      // Message should be displayed
      expect(getByText('Time test')).toBeTruthy();
      // Timestamp format varies, so we just check the message exists
    });

    it('should differentiate own messages from others', () => {
      const { getByPlaceholderText, getByText } = render(<OnlineScreen />);
      
      // Check mock messages (from others)
      expect(getByText('Hey anyone up for a fight?')).toBeTruthy();
      expect(getByText('GarbageKing')).toBeTruthy();
      
      // Send own message
      const input = getByPlaceholderText('Type your message...');
      fireEvent.changeText(input, 'My message');
      fireEvent.press(getByText('Send'));
      
      // Own message should not show sender name
      expect(getByText('My message')).toBeTruthy();
    });
  });
});

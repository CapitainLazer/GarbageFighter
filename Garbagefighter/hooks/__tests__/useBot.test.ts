/**
 * Tests for useBot hook
 */

import { renderHook, act } from '@testing-library/react-native';
import { useBot } from '../useBot';
import { PlayerState } from '../../types/game.types';

// Increase timeout for async operations
jest.setTimeout(10000);

describe('useBot hook', () => {
  const mockOnMove = jest.fn();
  const mockOnAttack = jest.fn();
  const mockOnParryStart = jest.fn();
  const mockOnParryEnd = jest.fn();

  const defaultBotState: PlayerState = {
    x: 100,
    y: 0,
    hits: 0,
    isAttacking: false,
    isParrying: false,
    cooldown: false,
    isStunned: false,
    facingRight: false,
  };

  const defaultPlayerState: PlayerState = {
    x: 300,
    y: 0,
    hits: 0,
    isAttacking: false,
    isParrying: false,
    cooldown: false,
    isStunned: false,
    facingRight: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('should not act when game is over', () => {
    renderHook(() =>
      useBot({
        botState: defaultBotState,
        playerState: defaultPlayerState,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: true,
      })
    );

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(mockOnMove).not.toHaveBeenCalled();
    expect(mockOnAttack).not.toHaveBeenCalled();
  });

  it('should not act when disabled', () => {
    renderHook(() =>
      useBot({
        botState: defaultBotState,
        playerState: defaultPlayerState,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: false,
        disabled: true,
      })
    );

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(mockOnMove).not.toHaveBeenCalled();
    expect(mockOnAttack).not.toHaveBeenCalled();
  });

  it('should move closer to player when too far', () => {
    const botFarAway: PlayerState = { ...defaultBotState, x: 100 };
    const player: PlayerState = { ...defaultPlayerState, x: 500 };

    renderHook(() =>
      useBot({
        botState: botFarAway,
        playerState: player,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: false,
      })
    );

    act(() => {
      jest.advanceTimersByTime(600);
    });

    expect(mockOnMove).toHaveBeenCalledWith('right');
  });

  it('should not act when bot is stunned', () => {
    const stunnedBot: PlayerState = { ...defaultBotState, isStunned: true };

    renderHook(() =>
      useBot({
        botState: stunnedBot,
        playerState: defaultPlayerState,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: false,
      })
    );

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(mockOnMove).not.toHaveBeenCalled();
    expect(mockOnAttack).not.toHaveBeenCalled();
  });

  it('should not act when bot is on cooldown', () => {
    const cooldownBot: PlayerState = { ...defaultBotState, cooldown: true };

    renderHook(() =>
      useBot({
        botState: cooldownBot,
        playerState: defaultPlayerState,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: false,
      })
    );

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(mockOnAttack).not.toHaveBeenCalled();
  });

  it('should cleanup interval on unmount', () => {
    const { unmount } = renderHook(() =>
      useBot({
        botState: defaultBotState,
        playerState: defaultPlayerState,
        onMove: mockOnMove,
        onAttack: mockOnAttack,
        onParryStart: mockOnParryStart,
        onParryEnd: mockOnParryEnd,
        gameOver: false,
      })
    );

    unmount();

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    // No calls should happen after unmount
    expect(mockOnMove).not.toHaveBeenCalled();
  });
});

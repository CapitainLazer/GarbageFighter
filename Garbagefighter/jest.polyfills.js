// Polyfills for Jest to prevent Expo Winter issues
const { EventEmitter } = require('events');

global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
global.TextDecoder = global.TextDecoder || require('util').TextDecoder;

// Mock native bridge config to prevent invariant errors
global.__fbBatchedBridgeConfig = {
  remoteModuleConfig: [],
  localModulesConfig: [],
};

// Mock TurboModuleRegistry
global.__turboModuleProxy = jest.fn((name) => {
  if (name === 'DeviceInfo') {
    return {
      getConstants: () => ({
        Dimensions: {
          window: { width: 375, height: 667, scale: 2, fontScale: 1 },
          screen: { width: 375, height: 667, scale: 2, fontScale: 1 },
        },
      }),
    };
  }
  return null;
});

// Mock Expo Winter globals with EventEmitter
if (typeof globalThis.expo === 'undefined') {
  globalThis.expo = {
    EventEmitter: EventEmitter,
    modules: {},
  };
}

// Mock Dimensions for React Native
jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  get: jest.fn(() => ({ width: 375, height: 812 })),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}), { virtual: true });

// Prevent Expo from loading Winter runtime
process.env.EXPO_USE_WINTER = '0';

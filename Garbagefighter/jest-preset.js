// Custom preset that loads polyfills before jest-expo
const { EventEmitter } = require('events');

// Setup global.expo BEFORE jest-expo preset loads
if (typeof globalThis.expo === 'undefined') {
  globalThis.expo = {
    EventEmitter: EventEmitter,
    modules: {},
  };
}

// Load original jest-expo preset
const jestExpoPreset = require('jest-expo/jest-preset');

module.exports = jestExpoPreset;

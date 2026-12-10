jest.mock('expo-sqlite/localStorage/install', () => ({}));

jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve()),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-plaid-link-sdk', () => ({
  createPlaidLinkSession: jest.fn(async () => ({
    open: jest.fn(async () => undefined),
  })),
}));

// The small Expo modules the phone uses, each answering as a phone where nothing was refused and nothing leaves.
const off = { remove() {} };
const yes = async () => ({ granted: true, status: "granted", canAskAgain: true, expires: "never", accessPrivileges: "all" });
// expo-clipboard
let copied = "";
export const getStringAsync = async () => copied;
export const setStringAsync = async (s: string) => ((copied = s), true);
export const setImageAsync = async () => {};
export const hasImageAsync = async () => false;
export const hasStringAsync = async () => !!copied;
export const getImageAsync = async () => null;
export const addClipboardListener = () => off;
// expo-crypto
export const randomUUID = () => crypto.randomUUID();
export const CryptoDigestAlgorithm = { SHA256: "SHA-256", SHA1: "SHA-1", SHA512: "SHA-512" };
export const digest = (a: string, d: BufferSource) => crypto.subtle.digest(a, d);
export const digestStringAsync = async (a: string, s: string) => [...new Uint8Array(await crypto.subtle.digest(a, new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const getRandomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
// expo-application, expo-device
export const nativeApplicationVersion = "1.0.0", nativeBuildVersion = "1", applicationId = "sample.app";
export const getIosPushNotificationServiceEnvironmentAsync = async () => null;
export const getIosIdForVendorAsync = async () => "sample";
export const modelName = "iPhone 17 Pro", deviceName = "Sam's iPhone", isDevice = false, osName = "iOS", osVersion = "26.5", brand = "Apple";
// expo-document-picker, expo-image-picker, expo-image-manipulator
export const getDocumentAsync = async () => ({ canceled: true, assets: null });
export const launchImageLibraryAsync = async () => ({ canceled: true, assets: null });
export const launchCameraAsync = launchImageLibraryAsync;
export const requestCameraPermissionsAsync = yes, getCameraPermissionsAsync = yes, requestMediaLibraryPermissionsAsync = yes, getMediaLibraryPermissionsAsync = yes;
export const SaveFormat = { JPEG: "jpeg", PNG: "png", WEBP: "webp" };
export const ImageManipulator = { manipulate: () => ({ resize() { return this; }, renderAsync: async () => ({ saveAsync: async () => ({ uri: "", width: 1, height: 1 }) }) }) };
// expo-font
export const loadAsync = async () => {}, isLoaded = () => true, useFonts = () => [true, null];
// expo-haptics
export const impactAsync = async () => {}, selectionAsync = async () => {}, notificationAsync = async () => {}, performAndroidHapticsAsync = async () => {};
export const ImpactFeedbackStyle = { Light: "light", Medium: "medium", Heavy: "heavy", Soft: "soft", Rigid: "rigid" };
export const NotificationFeedbackType = { Success: "success", Warning: "warning", Error: "error" };
export const AndroidHaptics = new Proxy({}, { get: (_, k) => String(k) }) as Record<string, string>;
// expo-linking, expo-web-browser, expo-sharing
export const openURL = async () => true, openSettings = async () => {}, clearInitialURL = () => {}, getInitialURL = async () => null, createURL = (p: string) => p, useURL = () => null, addEventListener = () => off;
export const openBrowserAsync = async () => ({ type: "dismiss" }), openAuthSessionAsync = openBrowserAsync, dismissBrowser = async () => {}, dismissAuthSession = () => {}, warmUpAsync = async () => {}, coolDownAsync = async () => {}, mayInitWithUrlAsync = async () => {}, maybeCompleteAuthSession = () => ({ type: "failed" });
export const WebBrowserPresentationStyle = { PAGE_SHEET: "pageSheet", FORM_SHEET: "formSheet", FULL_SCREEN: "fullScreen", OVER_FULL_SCREEN: "overFullScreen", AUTOMATIC: "automatic", POPOVER: "popover" };
export const isAvailableAsync = async () => true, shareAsync = async () => {};
// expo-splash-screen
export const setOptions = () => {}, hideAsync = async () => {}, hide = () => {}, preventAutoHideAsync = async () => true;
// expo-updates
export const isEnabled = false, updateId = null, isEmbeddedLaunch = true, channel = null, runtimeVersion = "sample";
export const reloadAsync = async () => {}, fetchUpdateAsync = async () => ({ isNew: false }), checkForUpdateAsync = async () => ({ isAvailable: false });
// expo-notifications
export const setNotificationHandler = () => {}, setNotificationCategoryAsync = async () => null, getLastNotificationResponse = () => null, clearLastNotificationResponse = () => {}, getLastNotificationResponseAsync = async () => null, getDevicePushTokenAsync = async () => ({ data: "" }), addPushTokenListener = () => off, addNotificationResponseReceivedListener = () => off, addNotificationReceivedListener = () => off, scheduleNotificationAsync = async () => "sample", cancelScheduledNotificationAsync = async () => {}, getAllScheduledNotificationsAsync = async () => [], setNotificationChannelAsync = async () => null, dismissNotificationAsync = async () => {}, getPresentedNotificationsAsync = async () => [], setBadgeCountAsync = async () => true;
export const AndroidImportance = { DEFAULT: 3, HIGH: 4, MAX: 5 };
export const SchedulableTriggerInputTypes = { DATE: "date", CALENDAR: "calendar", WEEKLY: "weekly", TIME_INTERVAL: "timeInterval" };
export const DEFAULT_ACTION_IDENTIFIER = "default";
// expo-calendar, expo-contacts, expo-location
export const getPermissionsAsync = yes, requestPermissionsAsync = yes, getForegroundPermissionsAsync = yes, requestForegroundPermissionsAsync = yes, getCalendarPermissionsAsync = yes, requestCalendarPermissionsAsync = yes, getRemindersPermissionsAsync = yes, requestRemindersPermissionsAsync = yes;
export const Accuracy = { Balanced: 3, High: 4, Low: 2, Lowest: 1, Highest: 5 };
export const EntityTypes = { EVENT: "event", REMINDER: "reminder" };
export const Fields = new Proxy({}, { get: (_, k) => String(k) }) as Record<string, string>;
export const getCurrentPositionAsync = async () => ({ coords: { latitude: 38.71, longitude: -9.14, accuracy: 20 }, timestamp: Date.now() });

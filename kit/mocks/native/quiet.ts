// Native libraries with nothing to draw (calls, the microphone, the web view).
const nothing = () => {};
const off = { remove: nothing };
export default new Proxy({}, { get: () => nothing }) as Record<string, (...a: unknown[]) => void>;
export const mediaDevices = { getUserMedia: async () => ({ getTracks: () => [], getAudioTracks: () => [] }), enumerateDevices: async () => [] };
export class RTCPeerConnection { createDataChannel() { return { send: nothing, close: nothing, addEventListener: nothing }; } addTrack() {} close() {} addEventListener() {} async createOffer() { return {}; } async setLocalDescription() {} async setRemoteDescription() {} }
export const DomWebView = () => null;
export const initialize = async () => true;
export const playPCMData = nothing, toggleRecording = nothing, tearDown = nothing, restart = nothing, bypassVoiceProcessing = nothing, clearQueue = nothing;
export const addExpoTwoWayAudioEventListener = () => off;
export const requestMicrophonePermissionsAsync = async () => ({ granted: true, status: "granted" });
export const getMicrophonePermissionsAsync = requestMicrophonePermissionsAsync;
export const codegenNativeComponent = () => () => null;
export const codegenNativeCommands = () => ({});
export const getAssetByID = (): { uri: string } | null => null; export const registerAsset = () => 0;

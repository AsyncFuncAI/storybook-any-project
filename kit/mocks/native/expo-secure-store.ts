// The keychain, for as long as the page is open. Never the browser's own storage.
const kept = new Map<string, string>();
export const getItem = (k: string) => kept.get(k) ?? null;
export const setItem = (k: string, v: string) => void kept.set(k, v);
export const getItemAsync = async (k: string) => getItem(k);
export const setItemAsync = async (k: string, v: string) => setItem(k, v);
export const deleteItemAsync = async (k: string) => void kept.delete(k);
export const AFTER_FIRST_UNLOCK = 0, AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY = 1, WHEN_UNLOCKED = 2, WHEN_UNLOCKED_THIS_DEVICE_ONLY = 3, ALWAYS = 4;

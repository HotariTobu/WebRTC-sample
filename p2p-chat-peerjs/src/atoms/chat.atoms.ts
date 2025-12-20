import { atom } from 'jotai';
import type { ChatMessage } from '@/types';

// Chat messages array
export const messagesAtom = atom<ChatMessage[]>([]);

// Add message action
export const addMessageAtom = atom(
  null,
  (get, set, message: ChatMessage) => {
    const messages = get(messagesAtom);
    set(messagesAtom, [...messages, message]);
  }
);

// Clear messages action
export const clearMessagesAtom = atom(null, (_get, set) => {
  set(messagesAtom, []);
});

// Derived atom: message count
export const messageCountAtom = atom((get) => get(messagesAtom).length);

// Derived atom: has messages
export const hasMessagesAtom = atom((get) => get(messagesAtom).length > 0);

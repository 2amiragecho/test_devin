export interface ShoppingItem {
  id: string;
  name: string;
  price: number | null;
  quantity: number;
  checked: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: string;
  items: ShoppingItem[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  parsedItems?: ParsedItem[];
}

export interface ParsedItem {
  name: string;
  quantity: number;
  price: number | null;
}

export interface Chat {
  id: string;
  createdAt: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  name: string;
}

export interface AppData {
  lists: ShoppingList[];
  chats: Chat[];
  profile: UserProfile;
}

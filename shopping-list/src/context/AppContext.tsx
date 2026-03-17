import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { AppData, ShoppingList, ShoppingItem, Chat, ChatMessage, UserProfile } from '../types';

const STORAGE_KEY = '@shopping_list_app_data';

const defaultData: AppData = {
  lists: [],
  chats: [],
  profile: { name: 'Мама' },
};

interface AppContextType {
  data: AppData;
  loading: boolean;
  // Lists
  addList: (name: string) => ShoppingList;
  deleteList: (id: string) => void;
  updateListName: (id: string, name: string) => void;
  // Items
  addItem: (listId: string, name: string, price: number | null, quantity: number) => void;
  toggleItem: (listId: string, itemId: string) => void;
  updateItem: (listId: string, itemId: string, updates: Partial<ShoppingItem>) => void;
  deleteItem: (listId: string, itemId: string) => void;
  // Chats
  addChat: () => Chat;
  deleteChat: (id: string) => void;
  addMessage: (chatId: string, message: ChatMessage) => void;
  // Profile
  updateProfile: (profile: Partial<UserProfile>) => void;
  // Create list from parsed items
  createListFromItems: (name: string, items: { name: string; quantity: number; price: number | null }[]) => ShoppingList;
  // Refresh
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [loading, setLoading] = useState(true);

  const saveData = useCallback(async (newData: AppData) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    } catch (e) {
      console.error('Error saving data:', e);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AppData;
        setData(parsed);
      }
    } catch (e) {
      console.error('Error loading data:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateData = useCallback((updater: (prev: AppData) => AppData) => {
    setData(prev => {
      const newData = updater(prev);
      saveData(newData);
      return newData;
    });
  }, [saveData]);

  const addList = useCallback((name: string): ShoppingList => {
    const newList: ShoppingList = {
      id: uuidv4(),
      name,
      createdAt: new Date().toISOString(),
      items: [],
    };
    updateData(prev => ({ ...prev, lists: [newList, ...prev.lists] }));
    return newList;
  }, [updateData]);

  const deleteList = useCallback((id: string) => {
    updateData(prev => ({ ...prev, lists: prev.lists.filter(l => l.id !== id) }));
  }, [updateData]);

  const updateListName = useCallback((id: string, name: string) => {
    updateData(prev => ({
      ...prev,
      lists: prev.lists.map(l => l.id === id ? { ...l, name } : l),
    }));
  }, [updateData]);

  const addItem = useCallback((listId: string, name: string, price: number | null, quantity: number) => {
    const newItem: ShoppingItem = {
      id: uuidv4(),
      name,
      price,
      quantity,
      checked: false,
    };
    updateData(prev => ({
      ...prev,
      lists: prev.lists.map(l =>
        l.id === listId ? { ...l, items: [...l.items, newItem] } : l
      ),
    }));
  }, [updateData]);

  const toggleItem = useCallback((listId: string, itemId: string) => {
    updateData(prev => ({
      ...prev,
      lists: prev.lists.map(l =>
        l.id === listId
          ? {
              ...l,
              items: l.items.map(i =>
                i.id === itemId ? { ...i, checked: !i.checked } : i
              ),
            }
          : l
      ),
    }));
  }, [updateData]);

  const updateItem = useCallback((listId: string, itemId: string, updates: Partial<ShoppingItem>) => {
    updateData(prev => ({
      ...prev,
      lists: prev.lists.map(l =>
        l.id === listId
          ? {
              ...l,
              items: l.items.map(i =>
                i.id === itemId ? { ...i, ...updates } : i
              ),
            }
          : l
      ),
    }));
  }, [updateData]);

  const deleteItem = useCallback((listId: string, itemId: string) => {
    updateData(prev => ({
      ...prev,
      lists: prev.lists.map(l =>
        l.id === listId
          ? { ...l, items: l.items.filter(i => i.id !== itemId) }
          : l
      ),
    }));
  }, [updateData]);

  const addChat = useCallback((): Chat => {
    const newChat: Chat = {
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      messages: [],
    };
    updateData(prev => ({ ...prev, chats: [newChat, ...prev.chats] }));
    return newChat;
  }, [updateData]);

  const deleteChat = useCallback((id: string) => {
    updateData(prev => ({ ...prev, chats: prev.chats.filter(c => c.id !== id) }));
  }, [updateData]);

  const addMessage = useCallback((chatId: string, message: ChatMessage) => {
    updateData(prev => ({
      ...prev,
      chats: prev.chats.map(c =>
        c.id === chatId ? { ...c, messages: [...c.messages, message] } : c
      ),
    }));
  }, [updateData]);

  const updateProfile = useCallback((profile: Partial<UserProfile>) => {
    updateData(prev => ({ ...prev, profile: { ...prev.profile, ...profile } }));
  }, [updateData]);

  const createListFromItems = useCallback((name: string, items: { name: string; quantity: number; price: number | null }[]): ShoppingList => {
    const newList: ShoppingList = {
      id: uuidv4(),
      name,
      createdAt: new Date().toISOString(),
      items: items.map(item => ({
        id: uuidv4(),
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        checked: false,
      })),
    };
    updateData(prev => ({ ...prev, lists: [newList, ...prev.lists] }));
    return newList;
  }, [updateData]);

  const refreshData = useCallback(async () => {
    await loadData();
  }, [loadData]);

  return (
    <AppContext.Provider
      value={{
        data,
        loading,
        addList,
        deleteList,
        updateListName,
        addItem,
        toggleItem,
        updateItem,
        deleteItem,
        addChat,
        deleteChat,
        addMessage,
        updateProfile,
        createListFromItems,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextType {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}

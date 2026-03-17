import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppContext } from '../context/AppContext';
import { ChatMessage, ParsedItem } from '../types';
import { Colors } from '../utils/colors';

const GEMINI_API_KEY = 'ВСТАВЬ_КЛЮЧ';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

type RootStackParamList = {
  HomeTabs: undefined;
  ChatDetail: { chatId: string };
  ListDetail: { listId: string };
};

const SYSTEM_PROMPT = `Ты — ИИ-помощник для приложения "Список покупок". 
Пользователь будет писать тебе список продуктов в произвольном формате.
Твоя задача — извлечь из текста товары и вернуть структурированный ответ.

ВАЖНО: Ты ДОЛЖЕН ответить ТОЛЬКО валидным JSON без маркдаун-обёртки. Формат:
{
  "items": [
    {"name": "Молоко", "quantity": 1},
    {"name": "Хлеб", "quantity": 2}
  ],
  "summary": "Нашла 2 товара в вашем списке"
}

Правила:
- Если количество не указано, ставь 1
- Если указано "2шт" или "x2" или "2 штуки" — ставь quantity: 2
- summary — короткое описание на русском что ты нашла
- Всегда отвечай на русском
- Не добавляй маркдаун-обёртку, только чистый JSON`;

export default function ChatDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'ChatDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, addMessage, createListFromItems } = useAppContext();
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const chat = data.chats.find(c => c.id === route.params.chatId);

  useEffect(() => {
    if (chat && chat.messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [chat?.messages.length]);

  if (!chat) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Чат не найден</Text>
      </View>
    );
  }

  const sendMessage = async () => {
    if (!inputText.trim() || loading) return;

    const userText = inputText.trim();
    setInputText('');

    const userMessage: ChatMessage = {
      role: 'user',
      text: userText,
    };
    addMessage(chat.id, userMessage);

    setLoading(true);

    try {
      const response = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: SYSTEM_PROMPT },
                { text: userText },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`API ошибка: ${response.status}`);
      }

      const result = await response.json();
      const textContent = result.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!textContent) {
        throw new Error('Пустой ответ от API');
      }

      // Clean markdown wrapper if present
      let cleanJson = textContent.trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }

      const parsed = JSON.parse(cleanJson);
      const items: ParsedItem[] = (parsed.items || []).map((item: { name: string; quantity?: number; price?: number | null }) => ({
        name: item.name,
        quantity: item.quantity || 1,
        price: item.price ?? null,
      }));

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        text: parsed.summary || `Найдено ${items.length} товаров`,
        parsedItems: items,
      };
      addMessage(chat.id, assistantMessage);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        text: `Ошибка: ${errorMessage}. Попробуйте ещё раз или проверьте API-ключ.`,
      };
      addMessage(chat.id, assistantMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToList = (items: ParsedItem[]) => {
    Alert.prompt(
      'Сохранить в список',
      'Введите название списка',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Сохранить',
          onPress: (name: string | undefined) => {
            if (name?.trim()) {
              const list = createListFromItems(
                name.trim(),
                items.map(i => ({ name: i.name, quantity: i.quantity, price: i.price }))
              );
              Alert.alert(
                'Готово!',
                `Список "${name.trim()}" создан с ${items.length} товарами`,
                [
                  { text: 'OK' },
                  {
                    text: 'Открыть',
                    onPress: () => navigation.navigate('ListDetail', { listId: list.id }),
                  },
                ]
              );
            }
          },
        },
      ],
      'plain-text',
      'Мой список'
    );
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.userBubble : styles.assistantBubble,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            isUser ? styles.userText : styles.assistantText,
          ]}
        >
          {item.text}
        </Text>

        {item.parsedItems && item.parsedItems.length > 0 && (
          <View style={styles.parsedList}>
            {item.parsedItems.map((parsed, idx) => (
              <View key={idx} style={styles.parsedItem}>
                <Text style={styles.parsedItemText}>
                  {parsed.name} {parsed.quantity > 1 ? `\u00d7${parsed.quantity}` : ''}
                </Text>
              </View>
            ))}
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => handleSaveToList(item.parsedItems!)}
            >
              <Feather name="save" size={18} color="#fff" />
              <Text style={styles.saveButtonText}>Сохранить в список</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={28} color={Colors.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ИИ-помощник</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        ref={flatListRef}
        data={chat.messages}
        keyExtractor={(_, index) => index.toString()}
        renderItem={renderMessage}
        contentContainerStyle={[
          styles.messagesList,
          chat.messages.length === 0 && styles.emptyMessagesList,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Feather name="message-circle" size={60} color={Colors.textTertiary} />
            <Text style={styles.emptyChatTitle}>Начните диалог</Text>
            <Text style={styles.emptyChatSubtitle}>
              Напишите список продуктов, например:{'\n'}
              «молоко, хлеб 2шт, яйца, масло»
            </Text>
          </View>
        }
      />

      {loading && (
        <View style={styles.loadingBar}>
          <ActivityIndicator size="small" color={Colors.accent} />
          <Text style={styles.loadingText}>ИИ думает...</Text>
        </View>
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder="Напишите список продуктов..."
          placeholderTextColor={Colors.textTertiary}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={1000}
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || loading) && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!inputText.trim() || loading}
        >
          <Feather name="send" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 8,
  },
  emptyMessagesList: {
    flex: 1,
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 18,
    padding: 14,
    marginBottom: 8,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#E8E8ED',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accent,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 22,
  },
  userText: {
    color: Colors.textPrimary,
  },
  assistantText: {
    color: '#fff',
  },
  parsedList: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.3)',
    paddingTop: 10,
  },
  parsedItem: {
    paddingVertical: 4,
  },
  parsedItemText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#fff',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 10,
    minHeight: 44,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  loadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 8,
  },
  inputBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.separator,
    alignItems: 'flex-end',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
    maxHeight: 100,
    minHeight: 44,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: Colors.textTertiary,
  },
  emptyChat: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyChatTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 16,
  },
  emptyChatSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 24,
  },
  errorText: {
    fontSize: 18,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 100,
  },
});

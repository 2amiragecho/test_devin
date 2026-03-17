import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  LayoutAnimation,
  UIManager,
  ActionSheetIOS,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { useAppContext } from '../context/AppContext';
import { ShoppingItem } from '../types';
import { Colors } from '../utils/colors';
import { formatPrice } from '../utils/formatPrice';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type RootStackParamList = {
  ListDetail: { listId: string };
};

export default function ListScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'ListDetail'>>();
  const navigation = useNavigation();
  const { data, toggleItem, addItem, deleteItem, updateItem, updateListName } = useAppContext();
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleText, setTitleText] = useState('');

  const list = data.lists.find(l => l.id === route.params.listId);

  const stats = useMemo(() => {
    if (!list) return { total: 0, remaining: 0, totalPrice: 0, remainingPrice: 0 };
    const total = list.items.reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0);
    const remaining = list.items
      .filter(i => !i.checked)
      .reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0);
    return {
      total: list.items.length,
      remaining: list.items.filter(i => !i.checked).length,
      totalPrice: total,
      remainingPrice: remaining,
    };
  }, [list]);

  if (!list) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Список не найден</Text>
      </View>
    );
  }

  const handleAddItem = () => {
    if (!newItemName.trim()) return;
    const price = newItemPrice.trim() ? parseFloat(newItemPrice.replace(',', '.')) : null;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    addItem(list.id, newItemName.trim(), price !== null && !isNaN(price) ? price : null, 1);
    setNewItemName('');
    setNewItemPrice('');
  };

  const handleToggle = (itemId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    toggleItem(list.id, itemId);
  };

  const handleLongPress = (item: ShoppingItem) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Отмена', 'Изменить цену', 'Изменить количество', 'Удалить'],
          destructiveButtonIndex: 3,
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) promptChangePrice(item);
          else if (buttonIndex === 2) promptChangeQuantity(item);
          else if (buttonIndex === 3) handleDeleteItem(item);
        }
      );
    } else {
      Alert.alert(
        item.name,
        'Выберите действие',
        [
          { text: 'Изменить цену', onPress: () => promptChangePrice(item) },
          { text: 'Изменить количество', onPress: () => promptChangeQuantity(item) },
          { text: 'Удалить', style: 'destructive', onPress: () => handleDeleteItem(item) },
          { text: 'Отмена', style: 'cancel' },
        ]
      );
    }
  };

  const promptChangePrice = (item: ShoppingItem) => {
    Alert.prompt(
      'Изменить цену',
      `Введите новую цену для "${item.name}"`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Сохранить',
          onPress: (value: string | undefined) => {
            if (value) {
              const price = parseFloat(value.replace(',', '.'));
              if (!isNaN(price)) {
                updateItem(list.id, item.id, { price });
              }
            }
          },
        },
      ],
      'plain-text',
      item.price?.toString() ?? '',
      'decimal-pad'
    );
  };

  const promptChangeQuantity = (item: ShoppingItem) => {
    Alert.prompt(
      'Изменить количество',
      `Введите новое количество для "${item.name}"`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Сохранить',
          onPress: (value: string | undefined) => {
            if (value) {
              const qty = parseInt(value, 10);
              if (!isNaN(qty) && qty > 0) {
                updateItem(list.id, item.id, { quantity: qty });
              }
            }
          },
        },
      ],
      'plain-text',
      item.quantity.toString(),
      'number-pad'
    );
  };

  const handleDeleteItem = (item: ShoppingItem) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    deleteItem(list.id, item.id);
  };

  const handleStartEditTitle = () => {
    setTitleText(list.name);
    setEditingTitle(true);
  };

  const handleSaveTitle = () => {
    if (titleText.trim()) {
      updateListName(list.id, titleText.trim());
    }
    setEditingTitle(false);
  };

  const renderItem = ({ item }: { item: ShoppingItem }) => (
    <TouchableOpacity
      style={[styles.itemRow, item.checked && styles.itemRowChecked]}
      activeOpacity={0.7}
      onPress={() => handleToggle(item.id)}
      onLongPress={() => handleLongPress(item)}
    >
      <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
        {item.checked && <Feather name="check" size={16} color="#fff" />}
      </View>
      <View style={styles.itemInfo}>
        <Text
          style={[styles.itemName, item.checked && styles.itemNameChecked]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        {item.quantity > 1 && (
          <Text style={styles.itemQuantity}>\u00d7{item.quantity}</Text>
        )}
      </View>
      <Text
        style={[
          styles.itemPrice,
          item.price === null && styles.itemPriceNull,
          item.checked && styles.itemPriceChecked,
        ]}
      >
        {formatPrice(item.price)}
      </Text>
    </TouchableOpacity>
  );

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
        {editingTitle ? (
          <TextInput
            style={styles.titleInput}
            value={titleText}
            onChangeText={setTitleText}
            onBlur={handleSaveTitle}
            onSubmitEditing={handleSaveTitle}
            autoFocus
            returnKeyType="done"
          />
        ) : (
          <TouchableOpacity onPress={handleStartEditTitle} style={styles.titleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {list.name}
            </Text>
            <Feather name="edit-2" size={16} color={Colors.textSecondary} style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCardBlue}>
          <Text style={styles.summaryLabel}>Итого</Text>
          <Text style={styles.summaryValueWhite}>{formatPrice(stats.totalPrice)}</Text>
        </View>
        <View style={styles.summaryCardWhite}>
          <Text style={styles.summaryLabel}>Осталось</Text>
          <Text style={styles.summaryValueOrange}>
            {stats.remaining} {getItemWord(stats.remaining)}
          </Text>
        </View>
      </View>

      <FlatList
        data={list.items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyItems}>
            <Feather name="package" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyItemsText}>Добавьте первый товар</Text>
          </View>
        }
      />

      <View style={styles.addPanel}>
        <TextInput
          style={styles.addInputName}
          placeholder="Товар"
          placeholderTextColor={Colors.textTertiary}
          value={newItemName}
          onChangeText={setNewItemName}
          returnKeyType="next"
        />
        <TextInput
          style={styles.addInputPrice}
          placeholder="Цена"
          placeholderTextColor={Colors.textTertiary}
          value={newItemPrice}
          onChangeText={setNewItemPrice}
          keyboardType="decimal-pad"
          returnKeyType="done"
        />
        <TouchableOpacity
          style={[styles.addButton, !newItemName.trim() && styles.addButtonDisabled]}
          onPress={handleAddItem}
          disabled={!newItemName.trim()}
        >
          <Feather name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function getItemWord(count: number): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;
  if (abs > 10 && abs < 20) return 'товаров';
  if (lastDigit === 1) return 'товар';
  if (lastDigit >= 2 && lastDigit <= 4) return 'товара';
  return 'товаров';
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
    backgroundColor: Colors.background,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  titleInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
    paddingVertical: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  summaryCardBlue: {
    flex: 1,
    backgroundColor: Colors.accent,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  summaryCardWhite: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  summaryValueWhite: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  summaryValueOrange: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.orange,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexGrow: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  itemRowChecked: {
    opacity: 0.6,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.separator,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: Colors.green,
    borderColor: Colors.green,
  },
  itemInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemName: {
    fontSize: 17,
    fontWeight: '500',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  itemQuantity: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginLeft: 6,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.accent,
    marginLeft: 12,
  },
  itemPriceNull: {
    color: Colors.red,
    fontSize: 14,
  },
  itemPriceChecked: {
    color: Colors.textSecondary,
  },
  emptyItems: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyItemsText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 12,
  },
  addPanel: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.separator,
    gap: 8,
    alignItems: 'center',
  },
  addInputName: {
    flex: 2,
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
    minHeight: 48,
  },
  addInputPrice: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
    minHeight: 48,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: Colors.textTertiary,
  },
  errorText: {
    fontSize: 18,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 100,
  },
});

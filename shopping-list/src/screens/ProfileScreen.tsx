import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { Colors } from '../utils/colors';
import { LinearGradient } from 'expo-linear-gradient';

export default function ProfileScreen() {
  const { data, updateProfile } = useAppContext();
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [newName, setNewName] = useState(data.profile.name);

  const totalLists = data.lists.length;
  const totalItems = data.lists.reduce((sum, l) => sum + l.items.length, 0);
  const checkedItems = data.lists.reduce(
    (sum, l) => sum + l.items.filter(i => i.checked).length,
    0
  );

  const getInitial = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const handleSaveName = () => {
    if (newName.trim()) {
      updateProfile({ name: newName.trim() });
    }
    setNameModalVisible(false);
  };

  const menuItems = [
    {
      icon: 'settings' as const,
      title: 'Настройки',
      subtitle: 'Уведомления, тема',
      onPress: () => Alert.alert('Настройки', 'Раздел в разработке'),
    },
    {
      icon: 'list' as const,
      title: 'Шаблоны списков',
      subtitle: 'Быстрое создание списков',
      onPress: () => Alert.alert('Шаблоны', 'Раздел в разработке'),
    },
    {
      icon: 'info' as const,
      title: 'О приложении',
      subtitle: 'Версия 1.0.0',
      onPress: () =>
        Alert.alert(
          'Список покупок',
          'Версия 1.0.0\n\nПриложение для удобного создания и управления списками покупок.\n\nСделано с любовью \u2764\uFE0F'
        ),
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Профиль</Text>
      </View>

      <TouchableOpacity
        style={styles.avatarSection}
        activeOpacity={0.8}
        onPress={() => {
          setNewName(data.profile.name);
          setNameModalVisible(true);
        }}
      >
        <View style={styles.avatarGradient}>
          <LinearGradient
            colors={['#007AFF', '#5856D6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarCircle}
          >
            <Text style={styles.avatarInitial}>{getInitial(data.profile.name)}</Text>
          </LinearGradient>
        </View>
        <Text style={styles.userName}>{data.profile.name}</Text>
        <Text style={styles.editHint}>Нажмите, чтобы изменить имя</Text>
      </TouchableOpacity>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalLists}</Text>
          <Text style={styles.statLabel}>Списков</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalItems}</Text>
          <Text style={styles.statLabel}>Товаров</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: Colors.green }]}>{checkedItems}</Text>
          <Text style={styles.statLabel}>Куплено</Text>
        </View>
      </View>

      <View style={styles.menuSection}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.menuItem,
              index === menuItems.length - 1 && styles.menuItemLast,
            ]}
            activeOpacity={0.7}
            onPress={item.onPress}
          >
            <View style={styles.menuIcon}>
              <Feather name={item.icon} size={22} color={Colors.accent} />
            </View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={Colors.textTertiary} />
          </TouchableOpacity>
        ))}
      </View>

      <Modal
        visible={nameModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNameModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setNameModalVisible(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Изменить имя</Text>
            <TextInput
              style={styles.modalInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Ваше имя"
              placeholderTextColor={Colors.textTertiary}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setNameModalVisible(false)}
              >
                <Text style={styles.modalButtonCancelText}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonCreate}
                onPress={handleSaveName}
              >
                <Text style={styles.modalButtonCreateText}>Сохранить</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatarGradient: {
    marginBottom: 12,
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  editHint: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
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
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.accent,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  menuSection: {
    marginHorizontal: 20,
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
    minHeight: 60,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#E8F0FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  menuSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.separator,
    borderRadius: 12,
    padding: 14,
    fontSize: 17,
    fontWeight: '500',
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    minHeight: 48,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  modalButtonCancelText: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalButtonCreate: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  modalButtonCreateText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
});

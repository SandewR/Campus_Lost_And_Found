import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  addItem,
  deleteItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
  type ItemStatus,
  type LostFoundItem,
} from '../../services/itemService';

type FilterOption = 'All' | ItemStatus;

const FILTER_OPTIONS: FilterOption[] = ['All', 'Lost', 'Found'];

export default function HomeScreen() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [message, setMessage] = useState('Loading notices...');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState<ItemStatus>('Lost');
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<FilterOption>('All');

const lostCount = items.filter((item) => item.status === 'Lost').length;

const foundCount = items.filter((item) => item.status === 'Found').length;

const filteredItems = useMemo(() => {
  if (filter === 'All') return items;

  return items.filter((item) => item.status === filter);
}, [items, filter]);

  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (notices) => {
        setItems(notices);
        setMessage('No notices yet.');
      },
      (error) => setMessage(`Could not load notices: ${error.message}`)
    );

    return unsubscribe;
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setTitle('');
    setLocation('');
    setContact('');
    setStatus('Lost');
    setModalVisible(true);
  }

  function openEditModal(item: LostFoundItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  }

  function closeModal() {
    if (!submitting) {
      setModalVisible(false);
    }
  }

  async function handleSave() {
    if (submitting) return;

    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }

    setSubmitting(true);

    try {
      const input = { title, location, contact, status };

      if (editingId !== null) {
        await updateItem(editingId, input);
      } else {
        await addItem(input);
      }

      setModalVisible(false);
    } catch {
      Alert.alert('Error', 'Could not save the notice.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(item: LostFoundItem) {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch {
      Alert.alert('Error', 'Could not update status.');
    }
  }

  function handleDelete(item: LostFoundItem) {
    Alert.alert(
      'Delete Notice',
      `Are you sure you want to delete "${item.title}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch {
              Alert.alert('Error', 'Could not delete item.');
            }
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.heading}>Campus Lost &amp; Found</Text>
          <Text style={styles.subtitle}>Live Cloud Sync via Firebase</Text>
        </View>

        <TouchableOpacity
          style={styles.postButton}
          onPress={openCreateModal}
        >
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.whiteText}>Post</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.lostStat]}>
          <Text style={styles.lostCount}>{lostCount}</Text>
          <Text style={styles.statLabel}>Lost Items</Text>
        </View>

        <View style={[styles.statCard, styles.foundStat]}>
          <Text style={styles.foundCount}>{foundCount}</Text>
          <Text style={styles.statLabel}>Found Items</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.filterChip,
              filter === option && styles.activeFilter,
            ]}
            onPress={() => setFilter(option)}
          >
            <Text
              style={[
                styles.filterText,
                filter === option && styles.whiteText,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 16 }}
        data={filteredItems}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="cloud-done-outline"
              size={48}
              color="#CBD5E1"
            />
            <Text style={styles.emptyTitle}>
              {items.length > 0
                ? 'No notices match this filter.'
                : message}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isLost = item.status === 'Lost';

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.itemTitle}>{item.title}</Text>

                <View
                  style={[
                    styles.badge,
                    { backgroundColor: isLost ? '#FEE2E2' : '#DCFCE7' },
                  ]}
                >
                  <Text
                    style={{
                      color: isLost ? '#DC2626' : '#16A34A',
                      fontWeight: '700',
                    }}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="location-outline" size={18} color="#64748B" />
                <Text style={styles.detailText}>{item.location}</Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="call-outline" size={18} color="#64748B" />
                <Text style={styles.detailText}>{item.contact}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.toggleButton}
                  onPress={() => handleToggleStatus(item)}
                >
                  <Ionicons
                    name={isLost ? 'checkmark-circle-outline' : 'help-circle-outline'}
                    size={18}
                    color="#2563EB"
                  />
                  <Text style={styles.toggleText}>
                    Mark as {isLost ? 'Found' : 'Lost'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.iconActions}>
                  <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="create-outline" size={22} color="#475569" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.iconButton, { backgroundColor: '#FEF2F2' }]}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons name="trash-outline" size={22} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.sheet} edges={['bottom']}>
            <View style={styles.modalHeader}>
              <Text style={styles.formTitle}>
                {editingId === null ? 'Post New Notice' : 'Edit Notice'}
              </Text>

              <TouchableOpacity onPress={closeModal} disabled={submitting}>
                <Ionicons name="close" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={styles.formBody}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.label}>Status</Text>

              <View style={styles.statusRow}>
                {(['Lost', 'Found'] as const).map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.statusButton,
                      status === option && {
                        backgroundColor: option === 'Lost' ? '#DC2626' : '#16A34A',
                        borderColor: option === 'Lost' ? '#DC2626' : '#16A34A',
                      },
                    ]}
                    onPress={() => setStatus(option)}
                    disabled={submitting}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        status === option && styles.whiteText,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Item Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Blue calculator"
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
                editable={!submitting}
              />

              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Main Library"
                placeholderTextColor="#94A3B8"
                value={location}
                onChangeText={setLocation}
                editable={!submitting}
              />

              <Text style={styles.label}>Contact Number</Text>
              <TextInput
                style={styles.input}
                placeholder="0700000000"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={contact}
                onChangeText={setContact}
                editable={!submitting}
              />

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}
                disabled={submitting}
              >
                <Text style={styles.whiteText}>
                  {submitting
                    ? 'Saving...'
                    : editingId === null
                      ? 'Publish to Cloud'
                      : 'Update Notice'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F8', padding: 16 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerCopy: { flex: 1 },
  heading: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  subtitle: { color: '#64748B', fontSize: 14, marginTop: 4 },

  postButton: {
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 4,
  },
  whiteText: { color: '#FFFFFF', fontWeight: '700' },

  statsRow: { flexDirection: 'row', gap: 12, marginVertical: 18 },
  statCard: { flex: 1, padding: 16, borderRadius: 14, alignItems: 'center' },
  lostStat: { backgroundColor: '#FEF2F2' },
  foundStat: { backgroundColor: '#F0FDF4' },
  lostCount: { fontSize: 28, fontWeight: '700', color: '#DC2626' },
  foundCount: { fontSize: 28, fontWeight: '700', color: '#16A34A' },
  statLabel: { color: '#475569', marginTop: 4 },

  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterChip: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
  },
  activeFilter: { backgroundColor: '#0F172A' },
  filterText: { color: '#475569', fontWeight: '600' },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  itemTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#0F172A' },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },

  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  detailText: { flex: 1, color: '#475569', fontSize: 14 },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 8,
    paddingTop: 12,
  },
  toggleButton: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    gap: 6,
  },
  toggleText: { color: '#2563EB', fontWeight: '600' },
  iconActions: { flexDirection: 'row', gap: 8 },
  iconButton: {
    backgroundColor: '#F1F5F9',
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 16 },
  emptyTitle: { color: '#475569', fontSize: 16, marginTop: 12, textAlign: 'center' },

  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '94%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  formTitle: { fontSize: 21, fontWeight: '700', color: '#0F172A' },
  formBody: { paddingHorizontal: 20, paddingBottom: 24 },
  label: { color: '#334155', fontWeight: '600', marginBottom: 6 },

  statusRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statusButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    alignItems: 'center',
  },
  input: {
    backgroundColor: '#F4F6F8',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    color: '#0F172A',
  },
  saveButton: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
});

import { Link, Redirect, type Href } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { CATEGORY_COLOR_OPTIONS } from '@/features/categories/categoriesApi';
import {
  useArchiveCategory,
  useCategories,
  useCreateCategory,
  useUpdateCategory,
} from '@/features/categories/useCategories';
import { fonts } from '@/theme/typography';
import type { Category } from '@/types';

export default function CategoriesScreen() {
  const { session, isLoading } = useAuth();
  const categoriesQuery = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const archiveCategory = useArchiveCategory();

  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [editing, setEditing] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#208AEF" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/sign-in" />;
  }

  const resetForm = () => {
    setName('');
    setColor(CATEGORY_COLOR_OPTIONS[0]);
    setEditing(null);
    setError(null);
  };

  const onSave = async () => {
    setError(null);
    try {
      if (editing) {
        await updateCategory.mutateAsync({ id: editing.id, patch: { name, color } });
      } else {
        await createCategory.mutateAsync({ name, color });
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
    }
  };

  const onArchive = (category: Category) => {
    Alert.alert('Archive category?', `${category.name} will hide from pickers.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: () => {
          void archiveCategory.mutateAsync(category.id).then(() => {
            if (editing?.id === category.id) {
              resetForm();
            }
          });
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Link href={'/' as Href} asChild>
          <Pressable accessibilityRole="button">
            <Text style={styles.back}>Back</Text>
          </Pressable>
        </Link>
        <Text style={styles.title}>Categories</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>{editing ? 'Rename category' : 'New category'}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name"
          style={styles.input}
          accessibilityLabel="Category name"
        />
        <Text style={styles.label}>Color</Text>
        <View style={styles.swatches}>
          {CATEGORY_COLOR_OPTIONS.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={`Color ${option}`}
              onPress={() => setColor(option)}
              style={[
                styles.swatch,
                { backgroundColor: option },
                color === option ? styles.swatchSelected : null,
              ]}
            />
          ))}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.formActions}>
          {editing ? (
            <Pressable accessibilityRole="button" onPress={resetForm} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void onSave();
            }}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>{editing ? 'Save' : 'Add category'}</Text>
          </Pressable>
        </View>
      </View>

      {categoriesQuery.isPending ? (
        <ActivityIndicator color="#208AEF" style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={categoriesQuery.data ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <Text style={styles.rowName}>{item.name}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setEditing(item);
                  setName(item.name);
                  setColor(item.color);
                  setError(null);
                }}
              >
                <Text style={styles.link}>Edit</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => onArchive(item)}>
                <Text style={styles.danger}>Archive</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { paddingHorizontal: 24, gap: 8, marginBottom: 12 },
  back: { fontFamily: fonts.bodySemi, color: '#208AEF', fontSize: 16 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 26,
    letterSpacing: -0.4,
    color: '#111111',
  },
  form: { paddingHorizontal: 24, gap: 8, marginBottom: 8 },
  label: { fontFamily: fonts.bodySemi, fontSize: 14, color: '#333333', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#dddddd',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 32, height: 32, borderRadius: 16 },
  swatchSelected: { borderWidth: 3, borderColor: '#111111' },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#208AEF',
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontFamily: fonts.bodySemi, color: '#ffffff', fontSize: 15 },
  secondaryBtn: {
    paddingHorizontal: 16,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  secondaryBtnText: { fontFamily: fonts.bodySemi, color: '#111111' },
  list: { paddingHorizontal: 24, paddingBottom: 32, gap: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  rowName: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: '#111111' },
  link: { fontFamily: fonts.bodySemi, color: '#208AEF' },
  danger: { fontFamily: fonts.bodySemi, color: '#9b1c1c' },
  error: { fontFamily: fonts.bodyMedium, color: '#9b1c1c' },
});

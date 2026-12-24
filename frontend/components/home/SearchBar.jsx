import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing } from './theme';

const SearchBar = ({ inputRef, value, onChangeText, onSubmit, onFocus, onBlur, onClear, showClear }) => (
    <View style={styles.bar}>
        <Pressable
            style={styles.button}
            onPress={() => onSubmit(value)}
            accessibilityRole="button"
            accessibilityLabel="Search"
        >
            <Ionicons name="search" size={22} color={colors.primary} />
        </Pressable>
        <TextInput
            ref={inputRef}
            style={styles.input}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={() => onSubmit(value)}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder="Search area, society, city"
            placeholderTextColor={colors.inactive}
            returnKeyType="search"
        />
        {showClear && (
            <Pressable style={styles.button} onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={22} color={colors.inactive} />
            </Pressable>
        )}
    </View>
);

export const RecentSearches = ({ items, onSelect }) => (
    <View style={styles.recents}>
        <Text style={styles.recentsTitle}>Recent searches</Text>
        {items.map((item) => (
            <Pressable key={item} style={styles.recentRow} onPress={() => onSelect(item)} accessibilityRole="button">
                <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.recentText} numberOfLines={1}>{item}</Text>
            </Pressable>
        ))}
    </View>
);

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: spacing.xs,
        backgroundColor: colors.card, borderRadius: radius.pill, ...shadow,
    },
    button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    input: { flex: 1, height: '100%', fontSize: 15, color: colors.text, paddingHorizontal: spacing.xs },
    recents: {
        marginTop: spacing.sm, padding: spacing.md, backgroundColor: colors.card,
        borderRadius: radius.card, ...shadow,
    },
    recentsTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
    recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
    recentText: { flex: 1, fontSize: 15, color: colors.text },
});

export default SearchBar;

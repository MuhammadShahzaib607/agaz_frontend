import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing } from './theme';

// value: null means "All". The other values are the ones stored on a property.
const PURPOSES = [
    { label: 'All', value: null },
    { label: 'For Sale', value: 'For Sale' },
    { label: 'For Rent', value: 'For Rent' },
];

const CATEGORIES = [
    { label: 'All', value: null, icon: 'view-grid-outline' },
    { label: 'House', value: 'House', icon: 'home-outline' },
    { label: 'Apartment', value: 'Apartment', icon: 'office-building-outline' },
    { label: 'Plot', value: 'Plot', icon: 'vector-square' },
    { label: 'Commercial', value: 'Commercial', icon: 'storefront-outline' },
    { label: 'Office', value: 'Office', icon: 'briefcase-outline' },
];

// Options are { label, value, count? }
export const SegmentedControl = ({ options, value, onChange }) => (
    <View style={styles.switch}>
        {options.map((option) => {
            const active = value === option.value;
            const counted = option.count !== undefined;
            return (
                <Pressable
                    key={option.label}
                    style={[styles.segment, active && styles.segmentActive]}
                    onPress={() => onChange(option.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                >
                    <Text
                        style={[styles.segmentText, active && styles.activeText]}
                        numberOfLines={counted ? 1 : undefined}
                        adjustsFontSizeToFit={counted}
                    >
                        {counted ? `${option.label} (${option.count})` : option.label}
                    </Text>
                </Pressable>
            );
        })}
    </View>
);

export const PurposeSwitch = ({ value, onChange }) => (
    <SegmentedControl options={PURPOSES} value={value} onChange={onChange} />
);

export const CategoryChips = ({ value, onChange }) => (
    <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.chipScroll}
        contentContainerStyle={styles.chipRow}
    >
        {CATEGORIES.map((option) => {
            const active = value === option.value;
            return (
                <Pressable
                    key={option.label}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => onChange(option.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                >
                    <MaterialCommunityIcons name={option.icon} size={18} color={active ? colors.primary : colors.textSecondary} />
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
                </Pressable>
            );
        })}
    </ScrollView>
);

const styles = StyleSheet.create({
    switch: {
        flexDirection: 'row', padding: spacing.xs, backgroundColor: colors.card,
        borderRadius: radius.pill, ...shadow,
    },
    segment: { flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
    segmentActive: { backgroundColor: colors.primary },
    segmentText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    activeText: { color: '#FFFFFF' },
    // Bleeds to the screen edges so chips scroll under the screen padding
    chipScroll: { marginHorizontal: -spacing.lg, marginTop: spacing.md },
    chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm },
    chip: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44,
        paddingHorizontal: spacing.lg, borderRadius: radius.pill,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    },
    chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    chipText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    chipTextActive: { color: colors.primary },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../home/theme';

const OPTIONS = ['All', 'Verified', 'Unverified'];

const FilterChips = ({ value, onChange }) => (
    <View style={styles.row}>
        {OPTIONS.map((option) => {
            const active = value === option;
            return (
                // The pressable is 44 high for touch; the chip inside looks 36 high.
                <Pressable
                    key={option}
                    style={styles.touch}
                    onPress={() => onChange(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                >
                    <View style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.text, active && styles.textActive]}>{option}</Text>
                    </View>
                </Pressable>
            );
        })}
    </View>
);

const styles = StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm },
    touch: { minHeight: 44, justifyContent: 'center' },
    chip: {
        minHeight: 36, paddingHorizontal: spacing.lg, borderRadius: radius.pill,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.card, borderWidth: 1, borderColor: '#E3E8E3',
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    text: { fontSize: 14, fontWeight: '600', color: '#555555' },
    textActive: { color: '#FFFFFF' },
});

export default FilterChips;

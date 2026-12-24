import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../home/theme';
import { card } from './styles';

// items are { label, icon, onPress }. danger rows are red and have no chevron.
const MenuSection = ({ title, items, danger }) => {
    const tint = danger ? colors.danger : colors.primary;

    return (
        <View style={styles.section}>
            {!!title && <Text style={styles.title} accessibilityRole="header">{title}</Text>}
            <View style={styles.card}>
                {items.map(({ label, icon, onPress }, index) => (
                    <View key={label}>
                        {index > 0 && <View style={styles.divider} />}
                        <Pressable
                            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                            onPress={onPress}
                            accessibilityRole="button"
                        >
                            <View style={[styles.iconBox, danger && styles.dangerBox]}>
                                <Ionicons name={icon} size={22} color={tint} />
                            </View>
                            <Text style={[styles.label, danger && { color: tint }]}>{label}</Text>
                            {!danger && <Ionicons name="chevron-forward" size={18} color={colors.inactive} />}
                        </Pressable>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    section: { gap: spacing.sm },
    title: {
        fontSize: 12, fontWeight: '600', color: '#777777', textTransform: 'uppercase',
        letterSpacing: 0.5, marginLeft: spacing.xs,
    },
    card: { ...card, overflow: 'hidden' },
    row: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    },
    pressed: { backgroundColor: '#F6F8F6' },
    iconBox: {
        width: 38, height: 38, borderRadius: 10, backgroundColor: '#F1F6F1',
        alignItems: 'center', justifyContent: 'center',
    },
    dangerBox: { backgroundColor: colors.dangerLight },
    label: { flex: 1, fontSize: 15, color: colors.text },
    // Starts where the label starts: row padding + icon box + gap
    divider: { height: 1, backgroundColor: '#F0F2F0', marginLeft: spacing.md + 38 + spacing.md },
});

export default MenuSection;

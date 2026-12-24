import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../home/theme';

const ROLES = [
    { value: 'Buyer', icon: 'key-outline' },
    { value: 'Seller', icon: 'pricetag-outline' },
    { value: 'Broker', icon: 'briefcase-outline' },
];

const RoleSelector = ({ value, onChange }) => (
    <View style={styles.row} accessibilityRole="radiogroup">
        {ROLES.map((role) => {
            const active = value === role.value;
            return (
                <Pressable
                    key={role.value}
                    style={[styles.card, active && styles.active]}
                    onPress={() => onChange(role.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={role.value}
                >
                    <Ionicons name={role.icon} size={22} color={active ? colors.primary : '#777777'} />
                    <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1} adjustsFontSizeToFit>
                        {role.value}
                    </Text>
                </Pressable>
            );
        })}
    </View>
);

const styles = StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.sm },
    card: {
        flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
        padding: spacing.sm, borderRadius: 12, borderWidth: 1.5, borderColor: '#E3E8E3', backgroundColor: colors.card,
    },
    active: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    label: { fontSize: 14, fontWeight: '600', color: '#555555' },
    activeLabel: { color: colors.primary },
});

export default RoleSelector;

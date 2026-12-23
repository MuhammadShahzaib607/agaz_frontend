import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../home/theme';

// 44 high for touch, 36 to the eye. removable chips are tinted and end with an X.
const Chip = ({ label, icon, active, removable, onPress }) => {
    const tint = active ? '#FFFFFF' : removable ? colors.primary : '#555555';

    return (
        <Pressable
            style={styles.touch}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={removable ? undefined : { selected: !!active }}
            accessibilityLabel={removable ? `Remove filter ${label}` : label}
        >
            <View style={[styles.chip, active && styles.active, removable && styles.removable]}>
                {!!icon && <MaterialCommunityIcons name={icon} size={16} color={tint} />}
                <Text style={[styles.text, { color: tint }]}>{label}</Text>
                {removable && <Ionicons name="close" size={14} color={tint} />}
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    touch: { minHeight: 44, justifyContent: 'center' },
    chip: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
        minHeight: 36, minWidth: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill,
        borderWidth: 1, borderColor: '#E3E8E3', backgroundColor: colors.card,
    },
    active: { backgroundColor: colors.primary, borderColor: colors.primary },
    removable: { backgroundColor: colors.primaryLight, borderColor: colors.primaryLight },
    text: { fontSize: 13, fontWeight: '600' },
});

export default Chip;

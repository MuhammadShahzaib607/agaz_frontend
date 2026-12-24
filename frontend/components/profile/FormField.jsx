import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../home/theme';
import { card } from './styles';

export const FormSection = ({ title, children }) => (
    <View style={styles.section}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        <View style={styles.card}>{children}</View>
    </View>
);

// Label above a 50px input. locked shows a read-only value with a lock icon.
export const FormField = ({ label, error, locked, multiline, hint, onFocus, onBlur, ...inputProps }) => {
    const [focused, setFocused] = useState(false);

    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <View style={[
                styles.box, multiline && styles.multilineBox, locked && styles.locked,
                focused && styles.focused, !!error && styles.invalid,
            ]}>
                <TextInput
                    style={[styles.input, multiline && styles.multiline, locked && styles.lockedText]}
                    placeholderTextColor={colors.inactive}
                    accessibilityLabel={locked ? `${label}, read only` : label}
                    editable={!locked}
                    multiline={multiline}
                    onFocus={() => { setFocused(true); onFocus?.(); }}
                    onBlur={() => { setFocused(false); onBlur?.(); }}
                    {...inputProps}
                />
                {locked && <Ionicons name="lock-closed-outline" size={18} color={colors.inactive} />}
            </View>
            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
            {hint}
        </View>
    );
};

// Shows matches from the list once three characters are typed
export const SuggestionField = ({ options, value, onChangeText, ...fieldProps }) => {
    const [open, setOpen] = useState(false);
    const matches = open && value.length >= 3
        ? options.filter((option) => option.toLowerCase().includes(value.toLowerCase()))
        : [];

    return (
        <View>
            <FormField
                value={value}
                onChangeText={(text) => { onChangeText(text); setOpen(true); }}
                {...fieldProps}
            />
            {matches.length > 0 && (
                <View style={styles.suggestions}>
                    {matches.map((option, index) => (
                        <Pressable
                            key={`${option}-${index}`}
                            style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}
                            onPress={() => { onChangeText(option); setOpen(false); }}
                            accessibilityRole="button"
                        >
                            <Text style={styles.suggestionText}>{option}</Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    section: { gap: spacing.sm },
    title: {
        fontSize: 12, fontWeight: '600', color: '#777777', textTransform: 'uppercase',
        letterSpacing: 0.5, marginLeft: spacing.xs,
    },
    card: { ...card, padding: spacing.lg, gap: spacing.md },
    field: { gap: spacing.xs },
    label: { fontSize: 13, color: '#555555' },
    box: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 50, paddingHorizontal: spacing.md,
        borderRadius: 12, borderWidth: 1, borderColor: '#E3E8E3', backgroundColor: colors.card,
    },
    multilineBox: { alignItems: 'flex-start' },
    locked: { backgroundColor: colors.background },
    focused: { borderColor: colors.primary },
    invalid: { borderColor: colors.danger },
    input: { flex: 1, minHeight: 48, fontSize: 15, color: colors.text, paddingVertical: spacing.sm },
    multiline: { minHeight: 110, textAlignVertical: 'top', paddingTop: spacing.md },
    lockedText: { color: '#777777' },
    error: { fontSize: 12, color: colors.danger },
    suggestions: {
        marginTop: spacing.xs, borderRadius: 12, borderWidth: 1, borderColor: '#E3E8E3',
        backgroundColor: colors.card, overflow: 'hidden',
    },
    suggestion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
    pressed: { backgroundColor: '#F6F8F6' },
    suggestionText: { fontSize: 14, color: colors.text },
});

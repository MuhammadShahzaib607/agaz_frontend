import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../home/theme';

// options are { key, label, icon, danger, selected }
const BottomSheet = ({ visible, title, options, onSelect, onClose }) => {
    const insets = useSafeAreaInsets();

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <View style={styles.root}>
                <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu" />
                <View style={styles.sheet} accessibilityViewIsModal>
                    <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, spacing.lg) }}>
                        <Text style={styles.title} numberOfLines={2} accessibilityRole="header">{title}</Text>
                        {options.map(({ key, label, icon, danger, selected }) => {
                            const color = danger ? colors.danger : selected ? colors.primary : colors.text;
                            return (
                                <Pressable
                                    key={key}
                                    style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                                    onPress={() => onSelect(key)}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: !!selected }}
                                >
                                    {!!icon && <Ionicons name={icon} size={20} color={color} />}
                                    <Text style={[styles.optionText, { color }]}>{label}</Text>
                                    {selected && <Ionicons name="checkmark" size={20} color={color} />}
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
    sheet: { maxHeight: '80%', backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
    title: { fontSize: 15, fontWeight: '700', color: colors.text, padding: spacing.lg, paddingBottom: spacing.sm },
    option: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        minHeight: 52, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    },
    pressed: { backgroundColor: colors.background },
    optionText: { flex: 1, fontSize: 15, fontWeight: '600' },
});

export default BottomSheet;

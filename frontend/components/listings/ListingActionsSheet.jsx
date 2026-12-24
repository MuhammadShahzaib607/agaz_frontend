import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../home/theme';

const ACTIONS = [
    { key: 'edit', label: 'Edit property', icon: 'pencil-outline', color: colors.text },
    { key: 'view', label: 'View details', icon: 'eye-outline', color: colors.text },
    { key: 'delete', label: 'Delete property', icon: 'trash-outline', color: colors.danger },
];

// property stays set while closing, so the title does not vanish during the fade.
const ListingActionsSheet = ({ visible, property, onClose, onSelect }) => {
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.root}>
                <Pressable
                    style={styles.backdrop}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close menu"
                />
                <View style={styles.sheet} accessibilityViewIsModal>
                    <ScrollView
                        bounces={false}
                        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, spacing.lg) }}
                    >
                        <View style={styles.handle} />
                        <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
                            {property?.title}
                        </Text>
                        {ACTIONS.map(({ key, label, icon, color }) => (
                            <Pressable
                                key={key}
                                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                                onPress={() => onSelect(key, property)}
                                accessibilityRole="button"
                            >
                                <Ionicons name={icon} size={20} color={color} />
                                <Text style={[styles.actionText, { color }]}>{label}</Text>
                            </Pressable>
                        ))}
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
    handle: {
        alignSelf: 'center', width: 36, height: 4, borderRadius: 2,
        marginTop: spacing.sm, backgroundColor: colors.border,
    },
    title: {
        fontSize: 15, fontWeight: '700', color: colors.text,
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    },
    action: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        minHeight: 52, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    },
    pressed: { backgroundColor: colors.background },
    actionText: { flex: 1, fontSize: 15, fontWeight: '600' },
});

export default ListingActionsSheet;

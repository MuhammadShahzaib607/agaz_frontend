import React from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import CoverImage from '../home/CoverImage';
import { colors, spacing } from '../home/theme';

const DeleteDialog = ({ property, deleting, error, onCancel, onDelete }) => {
    // Cannot be dismissed while the server is still answering
    const cancel = () => { if (!deleting) onCancel(); };

    return (
        <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={cancel}>
            <View style={styles.backdrop}>
                <View style={styles.dialog} accessibilityViewIsModal>
                    <ScrollView bounces={false} contentContainerStyle={styles.content}>
                        <Text style={styles.heading} accessibilityRole="header">Delete property?</Text>
                        <View style={styles.summary}>
                            <View style={styles.imageBox}>
                                <CoverImage uri={property.images?.[0]} />
                            </View>
                            <View style={styles.info}>
                                <Text style={styles.title} numberOfLines={2}>{property.title}</Text>
                                <Text style={styles.owner} numberOfLines={1}>
                                    {property.createdBy?.username || 'Unknown owner'}
                                </Text>
                            </View>
                        </View>
                        <Text style={styles.warning}>This cannot be undone</Text>
                        {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
                        <View style={styles.actions}>
                            <Pressable
                                style={[styles.button, styles.cancel, deleting && styles.disabled]}
                                onPress={cancel}
                                disabled={deleting}
                                accessibilityRole="button"
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.button, styles.delete]}
                                onPress={onDelete}
                                disabled={deleting}
                                accessibilityRole="button"
                                accessibilityLabel="Delete"
                                accessibilityState={{ busy: deleting }}
                            >
                                {deleting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.deleteText}>Delete</Text>}
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
    dialog: { maxHeight: '90%', backgroundColor: colors.card, borderRadius: 20 },
    content: { padding: 20, gap: spacing.md },
    heading: { fontSize: 18, fontWeight: '700', color: colors.text },
    summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    imageBox: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder },
    info: { flex: 1, gap: spacing.xs },
    title: { fontSize: 14, fontWeight: '600', color: colors.text },
    owner: { fontSize: 12, color: '#777777' },
    warning: { fontSize: 13, color: '#555555' },
    error: { fontSize: 13, color: colors.danger },
    actions: { flexDirection: 'row', gap: spacing.md },
    button: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    cancel: { borderWidth: 1, borderColor: '#E3E8E3' },
    cancelText: { fontSize: 15, fontWeight: '700', color: colors.text },
    delete: { backgroundColor: colors.danger },
    deleteText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
    disabled: { opacity: 0.45 },
});

export default DeleteDialog;

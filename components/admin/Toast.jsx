import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../home/theme';

const DURATION_MS = 4000;

// toast is { message, undo? }. A new object restarts the timer.
const Toast = ({ toast, bottom, onHide }) => {
    useEffect(() => {
        const timer = setTimeout(onHide, DURATION_MS);
        return () => clearTimeout(timer);
    }, [toast, onHide]);

    return (
        <View style={[styles.toast, { bottom }]} accessibilityLiveRegion="polite">
            <Text style={styles.message}>{toast.message}</Text>
            {!!toast.undo && (
                <Pressable style={styles.undo} onPress={() => { onHide(); toast.undo(); }} accessibilityRole="button">
                    <Text style={styles.undoText}>Undo</Text>
                </Pressable>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    toast: {
        position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', alignItems: 'center',
        gap: spacing.md, minHeight: 52, paddingLeft: spacing.lg, paddingRight: spacing.sm,
        borderRadius: 12, backgroundColor: colors.text,
    },
    message: { flex: 1, fontSize: 14, color: '#FFFFFF', paddingVertical: spacing.sm },
    undo: { minWidth: 56, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    undoText: { fontSize: 14, fontWeight: '700', color: '#A5D6A7' },
});

export default Toast;

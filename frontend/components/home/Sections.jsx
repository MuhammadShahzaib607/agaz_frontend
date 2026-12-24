import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing } from './theme';

export const SectionHeader = ({ title, actionLabel, onAction }) => (
    <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
        {!!actionLabel && (
            <Pressable style={styles.headerAction} onPress={onAction} accessibilityRole="button">
                <Text style={styles.headerActionText}>{actionLabel}</Text>
            </Pressable>
        )}
    </View>
);

// Placeholder with the same shape as a PropertyCard
export const SkeletonCard = ({ width }) => {
    const [opacity] = useState(() => new Animated.Value(1));

    useEffect(() => {
        const pulse = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        ]));
        pulse.start();
        return () => pulse.stop();
    }, [opacity]);

    return (
        <Animated.View style={[styles.skeleton, { opacity }, width && { width }]}>
            <View style={styles.skeletonImage} />
            <View style={styles.skeletonBody}>
                <View style={[styles.line, { width: '40%' }]} />
                <View style={[styles.line, { width: '85%' }]} />
                <View style={[styles.line, { width: '60%' }]} />
            </View>
        </Animated.View>
    );
};

export const MessageState = ({ icon, title, message, actionLabel, onAction }) => (
    <View style={styles.message}>
        <Ionicons name={icon} size={32} color={colors.inactive} />
        <Text style={styles.messageTitle}>{title}</Text>
        {!!message && <Text style={styles.messageText}>{message}</Text>}
        {!!actionLabel && (
            <Pressable style={styles.messageButton} onPress={onAction} accessibilityRole="button">
                <Text style={styles.messageButtonText}>{actionLabel}</Text>
            </Pressable>
        )}
    </View>
);

export const PostBanner = ({ onPress }) => (
    <View style={styles.banner}>
        <Text style={styles.bannerText}>Want to sell or rent your property?</Text>
        <Pressable style={styles.bannerButton} onPress={onPress} accessibilityRole="button">
            <Text style={styles.bannerButtonText}>Post Property</Text>
        </Pressable>
    </View>
);

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm, minHeight: 44,
    },
    headerTitle: { flex: 1, fontSize: 19, fontWeight: '700', color: colors.text },
    headerAction: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
    headerActionText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    skeleton: { backgroundColor: colors.card, borderRadius: radius.card, overflow: 'hidden', ...shadow },
    skeletonImage: { height: 168, backgroundColor: colors.placeholder },
    skeletonBody: { padding: spacing.md, gap: spacing.sm },
    line: { height: 12, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
    message: {
        alignItems: 'center', gap: spacing.sm, padding: spacing.xl,
        backgroundColor: colors.card, borderRadius: radius.card, ...shadow,
    },
    messageTitle: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center' },
    messageText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
    messageButton: {
        minHeight: 44, paddingHorizontal: spacing.xl, borderRadius: radius.pill,
        backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
    },
    messageButtonText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    banner: {
        marginTop: spacing.xl, padding: spacing.lg, gap: spacing.md,
        backgroundColor: colors.primary, borderRadius: radius.card,
    },
    bannerText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    bannerButton: {
        alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: spacing.xl,
        borderRadius: radius.pill, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    },
    bannerButtonText: { fontSize: 14, fontWeight: '700', color: colors.primary },
});

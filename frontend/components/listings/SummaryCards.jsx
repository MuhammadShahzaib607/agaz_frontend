import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../home/theme';

const VERIFIED_COLOR = '#A5D6A7';
const UNVERIFIED_COLOR = '#FBBF24';

const Legend = ({ color, label, count }) => (
    <View style={styles.legend}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        {count === undefined ? (
            <View style={styles.legendPlaceholder} />
        ) : (
            <Text style={styles.legendText}>{count}</Text>
        )}
        <Text style={styles.legendText}>{label}</Text>
    </View>
);

// counts is null while unknown, so a false 0 is never shown.
const SummaryCards = ({ counts }) => {
    const share = counts?.total ? counts.verified / counts.total : 0;

    return (
        <View
            style={styles.card}
            accessible
            accessibilityLabel={counts
                ? `Total properties: ${counts.total}. ${counts.verified} verified, ${counts.unverified} unverified`
                : 'Total properties: not loaded'}
        >
            <View style={styles.top}>
                <View style={styles.totals}>
                    <Text style={styles.label}>Total properties</Text>
                    {counts ? (
                        <Text style={styles.total}>{counts.total}</Text>
                    ) : (
                        <View style={styles.totalPlaceholder} />
                    )}
                </View>
                <View style={styles.iconCircle}>
                    <Ionicons name="business" size={22} color="#FFFFFF" />
                </View>
            </View>

            <View style={styles.track}>
                <View style={[styles.fill, { width: `${share * 100}%` }]} />
            </View>

            <View style={styles.legends}>
                <Legend color={VERIFIED_COLOR} label="Verified" count={counts?.verified} />
                <Legend color={UNVERIFIED_COLOR} label="Unverified" count={counts?.unverified} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        minHeight: 130, padding: 20, gap: spacing.sm, borderRadius: 20,
        backgroundColor: colors.primary, boxShadow: '0px 4px 14px rgba(27, 94, 32, 0.22)',
    },
    top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
    totals: { flex: 1 },
    label: { fontSize: 13, lineHeight: 17, color: 'rgba(255, 255, 255, 0.75)' },
    total: { fontSize: 34, lineHeight: 40, fontWeight: '700', color: '#FFFFFF' },
    totalPlaceholder: {
        width: 56, height: 32, marginVertical: spacing.xs, borderRadius: spacing.sm,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    iconCircle: {
        width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    fill: { height: '100%', borderRadius: 3, backgroundColor: VERIFIED_COLOR },
    legends: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
    legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 2 },
    legendText: { fontSize: 13, color: '#FFFFFF' },
    legendPlaceholder: { width: 16, height: 12, borderRadius: spacing.xs, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
});

export default SummaryCards;

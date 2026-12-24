import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../home/theme';

const Line = ({ label, value }) => (
    <View style={styles.line}>
        <Text style={styles.lineLabel}>{label}</Text>
        {value === undefined ? <View style={styles.linePlaceholder} /> : <Text style={styles.lineValue}>{value}</Text>}
    </View>
);

// counts is null while unknown, so a false 0 is never shown.
const Summary = ({ counts }) => (
    <View
        style={styles.card}
        accessible
        accessibilityLabel={counts
            ? `Waiting for review: ${counts.review}. Total ${counts.total}, verified ${counts.verified}, featured ${counts.featured}`
            : 'Counts not loaded'}
    >
        <View style={styles.main}>
            <Text style={styles.label}>Waiting for review</Text>
            {!counts ? (
                <View style={styles.placeholder} />
            ) : counts.review > 0 ? (
                <Text style={styles.number}>{counts.review}</Text>
            ) : (
                <Text style={styles.done}>All caught up</Text>
            )}
        </View>
        <View style={styles.side}>
            <Line label="Total" value={counts?.total} />
            <Line label="Verified" value={counts?.verified} />
            <Line label="Featured" value={counts?.featured} />
        </View>
    </View>
);

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: 20, borderRadius: 20,
        backgroundColor: colors.primary, boxShadow: '0px 4px 14px rgba(27, 94, 32, 0.22)',
    },
    main: { flex: 1, gap: spacing.xs },
    label: { fontSize: 13, color: 'rgba(255, 255, 255, 0.8)' },
    number: { fontSize: 34, lineHeight: 42, fontWeight: '700', color: '#FFFFFF' },
    done: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: '#FFFFFF' },
    placeholder: { width: 56, height: 34, borderRadius: spacing.sm, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
    side: { gap: spacing.xs, minWidth: 110 },
    line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
    lineLabel: { fontSize: 13, color: 'rgba(255, 255, 255, 0.8)' },
    lineValue: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
    linePlaceholder: { width: 20, height: 12, borderRadius: spacing.xs, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
});

export default Summary;

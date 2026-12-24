import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../home/theme';

// Placeholder with the same shape as a ListingCard
const ListingSkeleton = () => {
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
        <Animated.View style={[styles.card, { opacity }]}>
            <View style={styles.main}>
                <View style={styles.image} />
                <View style={styles.info}>
                    <View style={[styles.line, { width: '55%' }]} />
                    <View style={[styles.line, { width: '95%' }]} />
                    <View style={[styles.line, { width: '75%' }]} />
                    <View style={[styles.line, { width: '65%' }]} />
                </View>
            </View>
            <View style={styles.footer}>
                <View style={[styles.line, { width: '35%' }]} />
                <View style={[styles.line, { width: '30%' }]} />
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: spacing.md, backgroundColor: colors.card,
        borderRadius: radius.card, borderWidth: 1, borderColor: '#EEF1EE',
    },
    main: { flexDirection: 'row', gap: spacing.md },
    image: { width: 110, height: 120, borderRadius: 12, backgroundColor: colors.placeholder },
    info: { flex: 1, gap: spacing.md, paddingTop: spacing.xs },
    footer: {
        flexDirection: 'row', justifyContent: 'space-between',
        marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: '#F0F2F0',
    },
    line: { height: 12, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
});

export default ListingSkeleton;

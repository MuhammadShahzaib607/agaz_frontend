import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../home/theme';

const Line = ({ width }) => <View style={[styles.line, { width }]} />;

// Same shape as an AdminCard
const AdminSkeleton = () => {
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
        <Animated.View style={[styles.root, { opacity }]} accessible accessibilityLabel="Loading properties">
            {[0, 1, 2].map((index) => (
                <View key={index} style={styles.card}>
                    <View style={styles.top}>
                        <View style={styles.image} />
                        <View style={styles.info}>
                            <Line width="50%" />
                            <Line width="95%" />
                            <Line width="70%" />
                            <Line width="60%" />
                        </View>
                    </View>
                    <Line width="55%" />
                    <View style={styles.actions}>
                        <View style={styles.button} />
                        <View style={styles.button} />
                        <View style={styles.menu} />
                    </View>
                </View>
            ))}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    root: { gap: spacing.md },
    card: {
        padding: spacing.md, gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.card,
        borderWidth: 1, borderColor: '#EEF1EE',
    },
    top: { flexDirection: 'row', gap: spacing.md },
    image: { width: 104, height: 104, borderRadius: 12, backgroundColor: colors.placeholder },
    info: { flex: 1, gap: spacing.md, paddingTop: spacing.xs },
    line: { height: 12, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
    actions: { flexDirection: 'row', gap: spacing.sm },
    button: { flex: 1, height: 44, borderRadius: 12, backgroundColor: colors.placeholder },
    menu: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.placeholder },
});

export default AdminSkeleton;

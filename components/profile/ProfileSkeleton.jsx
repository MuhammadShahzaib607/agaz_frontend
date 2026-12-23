import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../home/theme';
import { card } from './styles';

const Line = ({ width }) => <View style={[styles.line, { width }]} />;

const Rows = ({ count }) => Array.from({ length: count }, (_, index) => (
    <View key={index} style={styles.row}>
        <View style={styles.icon} />
        <View style={styles.lines}>
            <Line width="30%" />
            <Line width="60%" />
        </View>
    </View>
));

// Same shape as the user card, information card and first menu card
const ProfileSkeleton = () => {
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
        <Animated.View style={[styles.root, { opacity }]} accessible accessibilityLabel="Loading profile">
            <View style={styles.userCard}>
                <View style={styles.top}>
                    <View style={styles.avatar} />
                    <View style={styles.lines}>
                        <Line width="70%" />
                        <Line width="90%" />
                        <Line width="30%" />
                    </View>
                </View>
                <View style={styles.button} />
            </View>
            <View style={styles.card}><Rows count={3} /></View>
            <View style={styles.card}><Rows count={3} /></View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    root: { gap: spacing.xl },
    userCard: { ...card, borderRadius: 20, padding: 20, gap: spacing.lg },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
    avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.placeholder },
    button: { height: 44, borderRadius: 12, backgroundColor: colors.placeholder },
    card: { ...card, padding: spacing.md, gap: spacing.lg },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    icon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.placeholder },
    lines: { flex: 1, gap: spacing.sm },
    line: { height: 12, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
});

export default ProfileSkeleton;

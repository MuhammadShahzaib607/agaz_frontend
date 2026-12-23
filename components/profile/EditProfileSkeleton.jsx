import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../home/theme';
import { card } from './styles';

const EditProfileSkeleton = () => {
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
            <View style={styles.avatar} />
            {[3, 3].map((fields, section) => (
                <View key={section} style={styles.card}>
                    {Array.from({ length: fields }, (_, index) => (
                        <View key={index} style={styles.field}>
                            <View style={styles.label} />
                            <View style={styles.input} />
                        </View>
                    ))}
                </View>
            ))}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    root: { gap: spacing.xl },
    avatar: { alignSelf: 'center', width: 104, height: 104, borderRadius: 52, backgroundColor: colors.placeholder },
    card: { ...card, padding: spacing.lg, gap: spacing.md },
    field: { gap: spacing.sm },
    label: { width: '30%', height: 12, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
    input: { height: 50, borderRadius: 12, backgroundColor: colors.placeholder },
});

export default EditProfileSkeleton;

import React, { memo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../home/theme';
import { formatCount } from './formatCount';
import { useLike } from './likesStore';

const LIKED_COLOR = '#E5484D';

// The heart with its like count, then the eye with its view count.
// Keep it outside the card's own button where possible, so a tap never opens the property.
// compact: the smaller size of grid cards. onLike: replaces the plain like toggle.
const PropertyStats = ({ property, views, style, compact, onLike, keepDelay }) => {
    const id = property._id;
    const like = useLike(id, !keepDelay);
    const [scale] = useState(() => new Animated.Value(1));

    // Views only go up, so the larger of the two numbers is the newer one
    const known = [like.views, views].filter((value) => value !== undefined && value !== null).map(Number);
    const shownViews = known.length > 0 ? Math.max(...known) : null;

    const textStyle = [styles.text, compact && styles.compactText];
    const iconSize = compact ? 14 : 18;

    const press = () => {
        if (onLike) return onLike(id);
        like.toggle(property); // first, so nothing delays the change
        scale.setValue(1);
        Animated.sequence([
            Animated.timing(scale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
        ]).start();
    };

    return (
        <View style={[styles.row, style]}>
            <Pressable
                style={styles.like}
                onPress={press}
                accessibilityRole="button"
                accessibilityLabel={like.liked ? 'Unlike property' : 'Like property'}
                accessibilityValue={like.likes === undefined ? undefined : { text: `${like.likes} likes` }}
            >
                <Animated.View style={{ transform: [{ scale }] }}>
                    <Ionicons
                        name={like.liked ? 'heart' : 'heart-outline'}
                        size={iconSize}
                        color={like.liked ? LIKED_COLOR : colors.textSecondary}
                    />
                </Animated.View>
                {like.likes !== undefined && (
                    <Text style={textStyle} maxFontSizeMultiplier={1.3}>{formatCount(like.likes)}</Text>
                )}
            </Pressable>

            {shownViews !== null && (
                <View style={styles.views} accessible accessibilityLabel={`${shownViews} views`}>
                    <Ionicons name="eye-outline" size={iconSize} color={colors.textSecondary} />
                    <Text style={textStyle} maxFontSizeMultiplier={1.3}>{formatCount(shownViews)}</Text>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    like: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minWidth: 44, minHeight: 44 },
    views: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    text: { fontSize: 12, color: colors.textSecondary },
    compactText: { fontSize: 11 },
});

export default memo(PropertyStats);

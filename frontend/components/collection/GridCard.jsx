import React, { memo, useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api';
import CoverImage from '../home/CoverImage';
import { formatPrice } from '../home/formatPrice';
import { colors, radius, spacing } from '../home/theme';
import PropertyStats from '../likes/PropertyStats';

const BLANK = '\u00A0'; // keeps an empty line's height, so all cards match

// The list responses have no purpose, size unit, status, address or verified flag,
// so each card reads them from the property itself. One cache per refresh.
export const createDetailsCache = () => ({ data: new Map(), requests: new Map() });

const loadDetails = (id, cache) => {
    if (!cache.requests.has(id)) {
        cache.requests.set(id, (async () => {
            try {
                const response = await axios.get(`${BASE_URL}/property/${id}`, await getAuthConfig());
                cache.data.set(id, response.data.data);
                return response.data.data;
            } catch (error) {
                console.warn('Card details failed:', error.response?.status ?? error.message);
                cache.requests.delete(id); // try again next time the card appears
                return null;
            }
        })());
    }
    return cache.requests.get(id);
};

const useDetails = (id, cache) => {
    const [details, setDetails] = useState(() => cache.data.get(id));

    useEffect(() => {
        let mounted = true;
        loadDetails(id, cache).then((result) => { if (mounted && result) setDetails(result); });
        return () => { mounted = false; };
    }, [id, cache]);

    return details;
};

export const Line = ({ style, children, ...props }) => (
    <Text style={style} numberOfLines={1} maxFontSizeMultiplier={1.4} {...props}>{children || BLANK}</Text>
);

// side: "saved" or "liked"
const GridCard = ({ property, side, width, cache, onOpen, onRemove }) => {
    const details = useDetails(property._id, cache);
    // What was on screen when it was added may be partial: the details fill it in
    const shown = { ...property, ...details };
    const price = shown.price === undefined ? '' : formatPrice(shown.price);
    const [opacity] = useState(() => new Animated.Value(1));
    const [leaving, setLeaving] = useState(false);

    const liked = side === 'liked';
    const sold = details?.status === 'Sold';
    const location = [shown.address, shown.city].filter(Boolean).join(', ');
    const area = shown.sizePostfix && Number(shown.areaSize) > 0 ? `${shown.areaSize} ${shown.sizePostfix}` : '';

    const remove = () => {
        if (leaving) return;
        setLeaving(true);
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true })
            .start(() => onRemove(side, property));
    };

    return (
        <Animated.View style={{ width, opacity }}>
            <View style={styles.card}>
                <Pressable
                    style={({ pressed }) => pressed && styles.pressed}
                    onPress={() => onOpen(property._id)}
                    accessibilityRole="button"
                    accessibilityLabel={[shown.title, price, location, sold && 'Sold'].filter(Boolean).join(', ')}
                >
                    <View style={styles.photo}>
                        <View style={[styles.fill, sold && styles.dimmed]}>
                            <CoverImage uri={shown.images?.[0]} />
                        </View>
                        {!!details?.purpose && (
                            <View style={styles.tag}>
                                <Text style={styles.tagText} maxFontSizeMultiplier={1.3}>{details.purpose}</Text>
                            </View>
                        )}
                        {sold && (
                            <View style={styles.soldBox}>
                                <Text style={styles.sold} maxFontSizeMultiplier={1.3}>Sold</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.info}>
                        <View style={styles.priceRow}>
                            <Line style={styles.price} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.75}>
                                {price}
                            </Line>
                            {details?.isVerified === true && (
                                <Ionicons name="checkmark-circle" size={14} color={colors.primary} accessibilityLabel="Verified" />
                            )}
                        </View>
                        <Line style={styles.title}>{shown.title}</Line>
                        <Line style={styles.grey}>{location}</Line>
                        <Line style={styles.grey}>{area}</Line>
                    </View>
                </Pressable>

                <PropertyStats
                    property={shown}
                    views={details?.totalViews}
                    style={styles.stats}
                    compact
                    keepDelay
                    onLike={liked ? remove : undefined}
                />
            </View>

            <Pressable
                style={styles.removeTouch}
                onPress={remove}
                accessibilityRole="button"
                accessibilityLabel={liked ? 'Remove from liked' : 'Remove from saved'}
            >
                <View style={styles.removeCircle}>
                    <Ionicons name={liked ? 'heart' : 'bookmark'} size={18} color={liked ? '#E5484D' : colors.primary} />
                </View>
            </Pressable>
        </Animated.View>
    );
};

export const cardStyle = {
    backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: '#EEF1EE',
    boxShadow: '0px 1px 6px rgba(0, 0, 0, 0.04)', overflow: 'hidden',
};

const styles = StyleSheet.create({
    card: cardStyle,
    pressed: { opacity: 0.9 },
    photo: { width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.placeholder },
    fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    dimmed: { opacity: 0.45 },
    tag: {
        position: 'absolute', left: spacing.sm, bottom: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 2,
        borderRadius: radius.pill, backgroundColor: colors.card,
    },
    tagText: { fontSize: 11, fontWeight: '700', color: colors.text },
    soldBox: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
    sold: {
        fontSize: 14, fontWeight: '700', color: '#FFFFFF', backgroundColor: 'rgba(0, 0, 0, 0.7)',
        paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, overflow: 'hidden',
    },
    info: { paddingHorizontal: spacing.sm, paddingTop: spacing.sm, gap: 2 },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    price: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.primary },
    title: { fontSize: 13, color: colors.text },
    grey: { fontSize: 12, color: colors.textSecondary },
    stats: { paddingHorizontal: spacing.sm },
    removeTouch: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    removeCircle: {
        width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card,
        alignItems: 'center', justifyContent: 'center',
    },
});

export default memo(GridCard);

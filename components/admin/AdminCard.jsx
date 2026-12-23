import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import CoverImage from '../home/CoverImage';
import { formatPrice } from '../home/formatPrice';
import { colors, radius, spacing } from '../home/theme';

const Button = ({ label, icon, solid, color = colors.primary, busy, disabled, onPress, accessibilityLabel }) => {
    const tint = solid ? '#FFFFFF' : color;

    return (
        <Pressable
            style={({ pressed }) => [styles.button, solid ? styles.solid : styles.outlined, pressed && styles.pressed]}
            onPress={onPress}
            disabled={busy || disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ busy, disabled: busy || disabled }}
        >
            {busy ? (
                <ActivityIndicator size="small" color={tint} />
            ) : (
                <>
                    {!!icon && <Ionicons name={icon} size={16} color={tint} />}
                    <Text style={[styles.buttonText, { color: tint }]} maxFontSizeMultiplier={1.4}>{label}</Text>
                </>
            )}
        </Pressable>
    );
};

const AdminCard = ({ property, verifying, featuring, deleting, onOpen, onVerify, onFeature, onMenu }) => {
    const { bedrooms, bathrooms, areaSize, sizePostfix, createdAt, totalViews, purpose } = property;
    const verified = property.isVerified === true;
    const featured = property.isFeatured === true;
    const owner = property.createdBy?.username || 'Unknown owner';
    const location = [property.address, property.city].filter(Boolean).join(', ');
    const specs = [
        Number(areaSize) > 0 && `${areaSize} ${sizePostfix ?? ''}`.trim(),
        Number(bedrooms) > 0 && `${bedrooms} Beds`,
        Number(bathrooms) > 0 && `${bathrooms} Baths`,
    ].filter(Boolean).join('  ·  ');
    const posted = createdAt && moment(new Date(createdAt));
    const meta = [
        posted && posted.isValid() && posted.format('D MMM YYYY'),
        totalViews !== undefined && `${totalViews} ${totalViews === 1 ? 'view' : 'views'}`,
    ].filter(Boolean).join('  ·  ');

    return (
        <View style={styles.card}>
            <Pressable
                style={({ pressed }) => [styles.top, pressed && styles.pressed]}
                onPress={() => onOpen(property._id)}
                accessibilityRole="button"
                accessibilityLabel={[property.title, formatPrice(property.price), location, specs].filter(Boolean).join(', ')}
            >
                <View style={styles.imageBox}>
                    <CoverImage uri={property.images?.[0]} />
                    {!!purpose && (
                        <View style={styles.purpose}>
                            <Text style={styles.purposeText} maxFontSizeMultiplier={1.3}>{purpose}</Text>
                        </View>
                    )}
                </View>
                <View style={styles.info}>
                    <Text style={styles.price}>{formatPrice(property.price)}</Text>
                    <Text style={styles.title} numberOfLines={2}>{property.title}</Text>
                    {!!location && <Text style={styles.location} numberOfLines={1}>{location}</Text>}
                    {!!specs && <Text style={styles.specs}>{specs}</Text>}
                </View>
            </Pressable>

            <View style={styles.meta}>
                <View style={styles.owner}>
                    <View style={styles.initial}>
                        <Text style={styles.initialText} allowFontScaling={false}>{owner.charAt(0).toUpperCase()}</Text>
                    </View>
                    <Text style={styles.metaText} numberOfLines={1}>{owner}</Text>
                </View>
                {!!meta && <Text style={styles.metaText}>{meta}</Text>}
            </View>

            <View style={styles.labels}>
                <View style={[styles.label, verified ? styles.verifiedLabel : styles.reviewLabel]}>
                    <Ionicons name={verified ? 'checkmark-circle' : 'time'} size={13} color={verified ? colors.primary : colors.warning} />
                    <Text style={[styles.labelText, { color: verified ? colors.primary : colors.warning }]}>
                        {verified ? 'Verified' : 'Needs review'}
                    </Text>
                </View>
                {featured && (
                    <View style={[styles.label, styles.verifiedLabel]}>
                        <Ionicons name="star" size={13} color={colors.primary} />
                        <Text style={[styles.labelText, { color: colors.primary }]}>Featured</Text>
                    </View>
                )}
            </View>

            <View style={styles.actions}>
                <Button
                    label={verified ? 'Unverify' : 'Verify'}
                    solid={!verified}
                    color="#555555"
                    busy={verifying}
                    disabled={deleting}
                    onPress={() => onVerify(property)}
                />
                <Button
                    label={featured ? 'Featured' : 'Feature'}
                    icon={featured ? 'star' : 'star-outline'}
                    busy={featuring}
                    disabled={deleting}
                    onPress={() => onFeature(property)}
                    accessibilityLabel={featured ? 'Remove from featured' : 'Feature'}
                />
                <Pressable
                    style={styles.menu}
                    onPress={() => onMenu(property)}
                    disabled={deleting}
                    accessibilityRole="button"
                    accessibilityLabel={`More options for ${property.title}`}
                >
                    <Ionicons name="ellipsis-vertical" size={18} color="#555555" />
                </Pressable>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: spacing.md, gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.card,
        borderWidth: 1, borderColor: '#EEF1EE', boxShadow: '0px 1px 6px rgba(0, 0, 0, 0.04)',
    },
    top: { flexDirection: 'row', gap: spacing.md },
    pressed: { opacity: 0.85 },
    imageBox: { width: 104, height: 104, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder },
    purpose: {
        position: 'absolute', left: 6, bottom: 6, maxWidth: 92, paddingHorizontal: spacing.sm, paddingVertical: 2,
        borderRadius: radius.pill, backgroundColor: colors.card,
    },
    purposeText: { fontSize: 11, fontWeight: '700', color: colors.text },
    info: { flex: 1, gap: spacing.xs },
    price: { fontSize: 17, fontWeight: '700', color: colors.primary },
    title: { fontSize: 14, fontWeight: '600', color: colors.text },
    location: { fontSize: 12, color: '#777777' },
    specs: { fontSize: 12, color: '#555555' },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    owner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
    initial: {
        width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.primaryLight,
    },
    initialText: { fontSize: 12, fontWeight: '700', color: colors.primary },
    metaText: { fontSize: 12, color: '#777777', flexShrink: 1 },
    labels: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    label: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
        paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill,
    },
    verifiedLabel: { backgroundColor: colors.primaryLight },
    reviewLabel: { backgroundColor: colors.warningLight },
    labelText: { fontSize: 12, fontWeight: '600' },
    actions: {
        flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.sm,
        borderTopWidth: 1, borderTopColor: '#F0F2F0',
    },
    button: {
        flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: spacing.xs,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    },
    solid: { backgroundColor: colors.primary, borderColor: colors.primary },
    outlined: { backgroundColor: colors.card, borderColor: '#E3E8E3' },
    buttonText: { fontSize: 14, fontWeight: '700' },
    menu: {
        width: 44, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: '#E3E8E3',
        alignItems: 'center', justifyContent: 'center',
    },
});

export default memo(AdminCard);

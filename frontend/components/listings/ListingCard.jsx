import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import CoverImage from '../home/CoverImage';
import PropertyStats from '../likes/PropertyStats';
import { formatPrice } from '../home/formatPrice';
import { colors, radius, spacing } from '../home/theme';

const STATUS_COLORS = {
    Available: colors.primary,
    Pending: colors.warning,
    Sold: colors.textSecondary,
};

const ListingCard = ({ property, isDeleting, onPress, onMenu }) => {
    const { bedrooms, bathrooms, areaSize, sizePostfix, createdAt, status, purpose } = property;
    const location = [property.address, property.city].filter(Boolean).join(', ');
    const verified = property.isVerified === true;
    const specs = [
        Number(areaSize) > 0 && `${areaSize} ${sizePostfix ?? ''}`.trim(),
        Number(bedrooms) > 0 && `${bedrooms} Beds`,
        Number(bathrooms) > 0 && `${bathrooms} Baths`,
    ].filter(Boolean).join('  ·  ');
    const posted = createdAt ? moment(createdAt).format('D MMM YYYY') : '';

    return (
        <View style={[styles.card, isDeleting && styles.deleting]}>
            <Pressable
                style={({ pressed }) => [styles.body, pressed && styles.pressed]}
                onPress={() => onPress(property._id)}
                disabled={isDeleting}
                accessibilityRole="button"
                accessibilityLabel={[
                    property.title, formatPrice(property.price), purpose, location, specs,
                    verified ? 'Verified' : 'Unverified', status, posted,
                ].filter(Boolean).join(', ')}
            >
                <View style={styles.main}>
                    <View style={styles.imageBox}>
                        <CoverImage uri={property.images?.[0]} />
                        {!!purpose && (
                            <View style={styles.tag}>
                                <Text style={styles.tagText} maxFontSizeMultiplier={1.3}>{purpose}</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.info}>
                        <Text style={styles.price}>{formatPrice(property.price)}</Text>
                        <Text style={styles.title} numberOfLines={2}>{property.title}</Text>

                        {!!location && (
                            <View style={styles.location}>
                                <Ionicons name="location-outline" size={13} color="#777777" />
                                <Text style={styles.locationText} numberOfLines={1}>{location}</Text>
                            </View>
                        )}

                        {!!specs && <Text style={styles.specs}>{specs}</Text>}
                    </View>
                </View>

                <View style={styles.footer}>
                    <View style={styles.footerLeft}>
                        <View style={styles.verification}>
                            <Ionicons
                                name={verified ? 'checkmark-circle' : 'time'}
                                size={14}
                                color={verified ? colors.primary : colors.warning}
                            />
                            <Text style={[styles.footerLabel, { color: verified ? colors.primary : colors.warning }]}>
                                {verified ? 'Verified' : 'Unverified'}
                            </Text>
                        </View>
                        {!!status && (
                            <Text style={[styles.footerLabel, { color: STATUS_COLORS[status] ?? colors.textSecondary }]}>
                                {status}
                            </Text>
                        )}
                    </View>
                    {!!posted && <Text style={styles.posted}>{posted}</Text>}
                </View>
            </Pressable>

            {/* Siblings of the card button so tapping them never opens details */}
            <PropertyStats property={property} views={property.totalViews} style={styles.likes} />

            {isDeleting ? (
                <View style={styles.menu} accessible accessibilityLabel="Deleting">
                    <ActivityIndicator size="small" color={colors.danger} />
                </View>
            ) : (
                <Pressable
                    style={styles.menu}
                    onPress={() => onMenu(property)}
                    accessibilityRole="button"
                    accessibilityLabel={`Options for ${property.title}`}
                >
                    <Ionicons name="ellipsis-vertical" size={18} color="#555555" />
                </Pressable>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: '#EEF1EE',
        boxShadow: '0px 1px 6px rgba(0, 0, 0, 0.04)',
    },
    deleting: { opacity: 0.6 },
    body: { padding: spacing.md, paddingBottom: 0 },
    likes: { paddingHorizontal: spacing.md },
    pressed: { opacity: 0.85 },
    main: { flexDirection: 'row', gap: spacing.md },
    imageBox: { width: 110, height: 120, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder },
    tag: {
        position: 'absolute', left: 6, bottom: 6, maxWidth: 98, paddingHorizontal: spacing.sm, paddingVertical: 2,
        borderRadius: radius.pill, backgroundColor: colors.card,
    },
    tagText: { fontSize: 11, fontWeight: '700', color: colors.text },
    info: { flex: 1, gap: spacing.xs },
    // Right padding keeps the price clear of the menu button
    price: { fontSize: 17, fontWeight: '700', color: colors.primary, paddingRight: 28 },
    title: { fontSize: 14, fontWeight: '600', color: colors.text },
    location: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    locationText: { flex: 1, fontSize: 12, color: '#777777' },
    specs: { fontSize: 12, color: '#555555' },
    footer: {
        flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm,
        marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: '#F0F2F0',
    },
    footerLeft: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
    verification: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    footerLabel: { fontSize: 12, fontWeight: '600' },
    posted: { fontSize: 11, color: '#999999' },
    menu: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

export default ListingCard;

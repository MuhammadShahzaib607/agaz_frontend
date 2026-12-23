import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import CoverImage from './CoverImage';
import { formatPrice } from './formatPrice';
import { colors, radius, shadow, spacing } from './theme';

export const FEATURED_CARD_WIDTH = 280;

const Spec = ({ icon, text }) => (
    <View style={styles.spec}>
        <MaterialCommunityIcons name={icon} size={16} color={colors.textSecondary} />
        <Text style={styles.specText}>{text}</Text>
    </View>
);

// layout: "list" (full width) or "featured" (fixed width, for horizontal scrolling)
const PropertyCard = ({ property, layout = 'list', isSaved, onToggleSave, onPress }) => {
    const location = [property.address, property.city].filter(Boolean).join(', ');
    const { bedrooms, bathrooms, areaSize, sizePostfix } = property;
    const featured = layout === 'featured';
    // Search results come without a price field, which is not the same as having no price
    const price = property.price === undefined ? 'See details for price' : formatPrice(property.price);

    return (
        <View style={[styles.card, featured && styles.featuredCard]}>
            <Pressable
                style={({ pressed }) => [styles.body, pressed && styles.pressed]}
                onPress={() => onPress(property._id)}
                accessibilityRole="button"
                accessibilityLabel={`${property.title}, ${price}`}
            >
                <View style={[styles.imageBox, featured && styles.featuredImageBox]}>
                    <CoverImage uri={property.images?.[0]} />

                    <View style={styles.tags}>
                        {!!property.purpose && (
                            <View style={styles.purposeTag}>
                                <Text style={styles.purposeText}>{property.purpose}</Text>
                            </View>
                        )}
                        {property.isVerified === true && (
                            <View style={styles.verifiedTag}>
                                <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" />
                                <Text style={styles.verifiedText}>Verified</Text>
                            </View>
                        )}
                    </View>
                </View>

                <View style={styles.content}>
                    <Text style={styles.price}>{price}</Text>
                    <Text style={styles.title} numberOfLines={2}>{property.title}</Text>

                    {!!location && (
                        <View style={styles.location}>
                            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                            <Text style={styles.locationText} numberOfLines={1}>{location}</Text>
                        </View>
                    )}

                    <View style={styles.specs}>
                        {Number(bedrooms) > 0 && <Spec icon="bed-outline" text={`${bedrooms} Beds`} />}
                        {Number(bathrooms) > 0 && <Spec icon="shower" text={`${bathrooms} Baths`} />}
                        {Number(areaSize) > 0 && <Spec icon="ruler-square" text={`${areaSize} ${sizePostfix ?? ''}`.trim()} />}
                    </View>
                </View>
            </Pressable>

            {/* Sibling of the card button so tapping the heart never opens details */}
            <Pressable
                style={styles.heart}
                onPress={() => onToggleSave(property._id)}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? 'Remove from saved' : 'Save property'}
            >
                <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={22} color={isSaved ? colors.saved : colors.text} />
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: radius.card, ...shadow },
    featuredCard: { width: FEATURED_CARD_WIDTH },
    body: { flexGrow: 1, borderRadius: radius.card, overflow: 'hidden' },
    pressed: { opacity: 0.9 },
    imageBox: { height: 192, backgroundColor: colors.placeholder },
    featuredImageBox: { height: 168 },
    tags: {
        position: 'absolute', left: spacing.md, bottom: spacing.md, right: spacing.md,
        flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm,
    },
    purposeTag: { backgroundColor: colors.card, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
    purposeText: { fontSize: 13, fontWeight: '700', color: colors.text },
    verifiedTag: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
        backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill,
    },
    verifiedText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
    heart: {
        position: 'absolute', top: spacing.sm, right: spacing.sm,
        width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.94)',
        alignItems: 'center', justifyContent: 'center',
    },
    content: { padding: spacing.md, gap: spacing.xs },
    price: { fontSize: 18, fontWeight: '800', color: colors.text },
    title: { fontSize: 15, lineHeight: 20, color: colors.text },
    location: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    locationText: { flex: 1, fontSize: 13, color: colors.textSecondary },
    specs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs, marginTop: spacing.xs },
    spec: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    specText: { fontSize: 13, color: colors.textSecondary },
});

export default PropertyCard;

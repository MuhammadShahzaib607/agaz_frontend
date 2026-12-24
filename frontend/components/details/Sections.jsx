import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import moment from 'moment';
import { formatPrice } from '../home/formatPrice';
import { colors, spacing } from '../home/theme';
import { formatCount } from '../likes/formatCount';
import { useLike } from '../likes/likesStore';
import { PHOTO_HEIGHT } from './PhotoGallery';

export const TEXT = '#1A1A1A';
export const SECONDARY = '#6B756D';
export const DIVIDER = '#EEF1EE';

const LINES = 5;

const AMENITIES = [
    ['utilities', 'electricity', 'Electricity', 'lightning-bolt-outline'],
    ['utilities', 'gas', 'Gas', 'fire'],
    ['utilities', 'water', 'Water', 'water-outline'],
    ['security', 'cctv', 'CCTV', 'cctv'],
    ['security', 'guard', 'Security guard', 'shield-account-outline'],
    ['security', 'gatedCommunity', 'Gated community', 'gate'],
    ['extraFeatures', 'gym', 'Gym', 'dumbbell'],
    ['extraFeatures', 'swimmingPool', 'Swimming pool', 'pool'],
    ['extraFeatures', 'garden', 'Garden', 'flower-outline'],
    ['extraFeatures', 'kidsPlayArea', 'Kids play area', 'seesaw'],
];

// Text that is really there: not empty and not "N/A"
export const present = (value) => {
    const text = typeof value === 'string' ? value.trim() : '';
    return text && text.toUpperCase() !== 'N/A' ? text : '';
};

const Section = ({ title, children }) => (
    <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">{title}</Text>
        {children}
    </View>
);

const Stat = ({ icon, text }) => (
    <View style={styles.stat}>
        <Ionicons name={icon} size={15} color={SECONDARY} />
        <Text style={styles.statText}>{text}</Text>
    </View>
);

export const Summary = ({ property }) => {
    const like = useLike(property._id);
    const views = Math.max(Number(like.views) || 0, Number(property.totalViews) || 0);
    const posted = property.createdAt ? moment(new Date(property.createdAt)) : null;
    const location = [present(property.address), present(property.city)].filter(Boolean).join(', ');
    const tags = [property.purpose, property.propertyType, property.status].map(present).filter(Boolean);

    return (
        <View style={styles.summary}>
            <View style={styles.tags}>
                {tags.map((tag) => (
                    <View key={tag} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                    </View>
                ))}
                {property.isVerified === true && (
                    <View style={[styles.tag, styles.verified]}>
                        <Ionicons name="checkmark-circle-outline" size={13} color={colors.primary} />
                        <Text style={[styles.tagText, styles.verifiedText]}>Verified</Text>
                    </View>
                )}
            </View>

            <Text style={styles.price}>{formatPrice(property.price)}</Text>
            <Text style={styles.title}>{property.title}</Text>

            {!!location && (
                <View style={styles.location}>
                    <Ionicons name="location-outline" size={17} color={SECONDARY} style={styles.pin} />
                    <Text style={styles.locationText}>{location}</Text>
                </View>
            )}

            <View style={styles.stats}>
                {like.likes !== undefined && (
                    <Stat icon="heart-outline" text={`${formatCount(like.likes)} ${like.likes === 1 ? 'like' : 'likes'}`} />
                )}
                <Stat icon="eye-outline" text={`${formatCount(views)} ${views === 1 ? 'view' : 'views'}`} />
                {!!posted && posted.isValid() && <Stat icon="calendar-outline" text={posted.format('D MMM YYYY')} />}
            </View>
        </View>
    );
};

export const Overview = ({ property }) => {
    const positive = (value) => (Number(value) > 0 ? String(value) : '');
    const area = positive(property.areaSize);
    const rows = [
        ['home-outline', 'Type', present(property.propertyType)],
        ['tag-outline', 'Purpose', present(property.purpose)],
        ['ruler-square', 'Area', area && `${area} ${property.sizePostfix ?? ''}`.trim()],
        ['bed-outline', 'Bedrooms', positive(property.bedrooms)],
        ['shower', 'Bathrooms', positive(property.bathrooms)],
        ['car-outline', 'Parking', positive(property.parking)],
        ['information-outline', 'Status', present(property.status)],
    ].filter(([, , value]) => value);

    if (rows.length === 0) return null;
    return (
        <Section title="Overview">
            <View style={styles.grid}>
                {rows.map(([icon, label, value]) => (
                    <View key={label} style={styles.cell}>
                        <MaterialCommunityIcons name={icon} size={22} color={SECONDARY} />
                        <View style={styles.cellText}>
                            <Text style={styles.label}>{label}</Text>
                            <Text style={styles.value}>{value}</Text>
                        </View>
                    </View>
                ))}
            </View>
        </Section>
    );
};

export const Description = ({ text }) => {
    const [open, setOpen] = useState(false);
    const [full, setFull] = useState(0); // height of the whole text
    const [short, setShort] = useState(0); // height of the first five lines

    if (!present(text)) return null;
    return (
        <Section title="Description">
            <View>
                {/* Unseen copy, only to learn whether five lines are enough */}
                <Text
                    style={[styles.body, styles.measure]}
                    onLayout={(event) => setFull(event.nativeEvent.layout.height)}
                    aria-hidden
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                >
                    {text}
                </Text>
                <Text
                    style={styles.body}
                    numberOfLines={open ? undefined : LINES}
                    onLayout={(event) => { if (!open) setShort(event.nativeEvent.layout.height); }}
                >
                    {text}
                </Text>
            </View>
            {short > 0 && full > short + 1 && (
                <Pressable style={styles.more} onPress={() => setOpen(!open)} accessibilityRole="button">
                    <Text style={styles.moreText}>{open ? 'Show less' : 'Read more'}</Text>
                </Pressable>
            )}
        </Section>
    );
};

export const Amenities = ({ property }) => {
    const items = AMENITIES.filter(([group, key]) => property[group]?.[key] === true);

    if (items.length === 0) return null;
    return (
        <Section title="Amenities">
            <View style={styles.grid}>
                {items.map(([, key, label, icon]) => (
                    <View key={key} style={styles.cell}>
                        <MaterialCommunityIcons name={icon} size={22} color={colors.primary} />
                        <Text style={styles.amenity}>{label}</Text>
                    </View>
                ))}
            </View>
        </Section>
    );
};

export const Location = ({ property }) => {
    const rows = [
        ['Address', present(property.address)],
        ['City', present(property.city)],
        ['State', present(property.state)],
        ['Country', present(property.country)],
    ].filter(([, value]) => value);

    if (rows.length === 0) return null;
    return (
        <Section title="Location">
            {rows.map(([label, value]) => (
                <View key={label} style={styles.line}>
                    <Text style={[styles.label, styles.lineLabel]}>{label}</Text>
                    <Text style={[styles.body, styles.lineValue]}>{value}</Text>
                </View>
            ))}
        </Section>
    );
};

export const ListedBy = ({ owner }) => {
    const name = present(owner?.username) || 'Unknown owner';

    return (
        <Section title="Listed by">
            <View style={styles.owner}>
                <View style={styles.avatar}>
                    <Text style={styles.initial} allowFontScaling={false}>{name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.cellText}>
                    <Text style={styles.ownerName}>{name}</Text>
                    <Text style={styles.label}>Property owner</Text>
                </View>
            </View>
        </Section>
    );
};

const Block = ({ width, height = 14 }) => <View style={[styles.block, { width, height }]} />;

export const Skeleton = () => (
    <View accessibilityLabel="Loading">
        <View style={styles.skeletonPhoto} />
        <View style={styles.skeletonThumbs}>
            {[0, 1, 2, 3].map((key) => <Block key={key} width={60} height={60} />)}
        </View>
        <View style={styles.skeletonBody}>
            <Block width="45%" height={22} />
            <Block width="55%" height={28} />
            <Block width="85%" height={18} />
            <Block width="70%" />
            <View style={styles.skeletonGap} />
            <Block width="35%" height={18} />
            <Block width="100%" />
            <Block width="90%" />
        </View>
    </View>
);

const styles = StyleSheet.create({
    summary: { padding: spacing.lg, paddingTop: spacing.lg, gap: spacing.sm },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    tag: {
        flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 999, borderWidth: 1, borderColor: DIVIDER,
    },
    tagText: { fontSize: 12, fontWeight: '600', color: SECONDARY },
    verified: { borderColor: colors.primaryLight, backgroundColor: colors.primaryLight },
    verifiedText: { color: colors.primary },
    price: { fontSize: 28, fontWeight: '700', color: colors.primary, marginTop: spacing.xs },
    title: { fontSize: 19, fontWeight: '600', color: TEXT, lineHeight: 26 },
    location: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
    pin: { marginTop: 2 },
    locationText: { flex: 1, fontSize: 14, color: SECONDARY, lineHeight: 20 },
    stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs, marginTop: spacing.xs },
    stat: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    statText: { fontSize: 12, color: SECONDARY },

    section: {
        marginHorizontal: spacing.lg, paddingVertical: spacing.xl, gap: spacing.md,
        borderTopWidth: 1, borderTopColor: DIVIDER,
    },
    heading: { fontSize: 17, fontWeight: '700', color: TEXT },
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg },
    cell: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: spacing.sm },
    cellText: { flex: 1, gap: 2 },
    label: { fontSize: 12, color: SECONDARY },
    value: { fontSize: 15, fontWeight: '700', color: TEXT },
    amenity: { flex: 1, fontSize: 14, color: TEXT },
    body: { fontSize: 15, lineHeight: 24, color: TEXT },
    measure: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none' },
    more: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -spacing.sm },
    moreText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    line: { flexDirection: 'row', gap: spacing.md },
    lineLabel: { width: 80, lineHeight: 24 },
    lineValue: { flex: 1 },
    owner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    avatar: {
        width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.primaryLight,
    },
    initial: { fontSize: 19, fontWeight: '700', color: colors.primary },
    ownerName: { fontSize: 16, fontWeight: '700', color: TEXT },

    skeletonPhoto: { height: PHOTO_HEIGHT, backgroundColor: colors.placeholder },
    skeletonThumbs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    skeletonBody: { padding: spacing.lg, gap: spacing.md },
    skeletonGap: { height: spacing.sm },
    block: { borderRadius: 8, backgroundColor: colors.placeholder },
});

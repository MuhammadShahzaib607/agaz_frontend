import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import CoverImage from './CoverImage';
import { formatPrice } from './formatPrice';
import { SectionHeader } from './Sections';
import { colors, radius, shadow, spacing } from './theme';

const TOOLS = [
    { label: 'Post Property', icon: 'home-plus-outline', route: '/listProperty' },
    { label: 'Area Converter', icon: 'ruler-square', route: '/areaConverter' },
    { label: 'Loan Calculator', icon: 'calculator-variant-outline', route: '/loanCalculator' },
    { label: 'My Collection', icon: 'bookmark-multiple-outline', route: '/savedProperties' },
];

const LAKH = 100000;
const CRORE = 10000000;

const range = (label, min, max) => ({ label, minPrice: min ? String(min) : '', maxPrice: max ? String(max) : '' });

const SALE_BUDGETS = [
    range('Under 50 Lakh', 0, 50 * LAKH),
    range('50 Lakh - 1 Crore', 50 * LAKH, CRORE),
    range('1 - 2 Crore', CRORE, 2 * CRORE),
    range('2 - 5 Crore', 2 * CRORE, 5 * CRORE),
    range('Above 5 Crore', 5 * CRORE, 0),
];

const RENT_BUDGETS = [
    range('Under 30,000', 0, 30000),
    range('30,000 - 60,000', 30000, 60000),
    range('60,000 - 1 Lakh', 60000, LAKH),
    range('Above 1 Lakh', LAKH, 0),
];

// Bleeds to the screen edges, like the featured row
const Row = ({ children }) => (
    <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.row}
    >
        {children}
    </ScrollView>
);

export const QuickTools = ({ onOpen }) => (
    <View style={styles.tools}>
        {TOOLS.map((tool) => (
            <Pressable
                key={tool.route}
                style={({ pressed }) => [styles.tool, pressed && styles.pressed]}
                onPress={() => onOpen(tool.route)}
                accessibilityRole="button"
            >
                <View style={styles.toolIcon}>
                    <MaterialCommunityIcons name={tool.icon} size={26} color={colors.primary} />
                </View>
                <Text style={styles.toolLabel} maxFontSizeMultiplier={1.2}>{tool.label}</Text>
            </Pressable>
        ))}
    </View>
);

export const BrowseByCity = ({ cities, showCounts, onSelect }) => (
    <View style={styles.section}>
        <SectionHeader title="Browse by City" />
        <Row>
            {cities.map((city) => (
                <Pressable
                    key={city.name}
                    style={({ pressed }) => [styles.city, pressed && styles.pressed]}
                    onPress={() => onSelect(city.name)}
                    accessibilityRole="button"
                >
                    <Ionicons name="business-outline" size={24} color={colors.primary} />
                    <View>
                        <Text style={styles.cityName} numberOfLines={1}>{city.name}</Text>
                        {showCounts && (
                            <Text style={styles.small}>{city.count} {city.count === 1 ? 'property' : 'properties'}</Text>
                        )}
                    </View>
                </Pressable>
            ))}
        </Row>
    </View>
);

export const BrowseByBudget = ({ rent, onSelect }) => (
    <View style={styles.section}>
        <SectionHeader title="Browse by Budget" />
        <Row>
            {(rent ? RENT_BUDGETS : SALE_BUDGETS).map(({ label, minPrice, maxPrice }) => (
                <Pressable
                    key={label}
                    style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
                    onPress={() => onSelect({ minPrice, maxPrice, purpose: rent ? 'For Rent' : 'For Sale' })}
                    accessibilityRole="button"
                >
                    <Text style={styles.pillText}>{label}</Text>
                </Pressable>
            ))}
        </Row>
    </View>
);

export const RecentlyViewed = ({ items, onOpen, onClear }) => (
    <View style={styles.section}>
        <SectionHeader title="Recently Viewed" actionLabel="Clear" onAction={onClear} />
        <Row>
            {items.map((item) => (
                <Pressable
                    key={item._id}
                    style={({ pressed }) => [styles.recent, pressed && styles.pressed]}
                    onPress={() => onOpen(item._id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}, ${formatPrice(item.price)}`}
                >
                    <View style={styles.recentImage}>
                        <CoverImage uri={item.image} />
                    </View>
                    <View style={styles.recentBody}>
                        <Text style={styles.recentPrice} numberOfLines={1}>{formatPrice(item.price)}</Text>
                        <Text style={styles.recentTitle} numberOfLines={1}>{item.title}</Text>
                        {!!item.city && <Text style={styles.small} numberOfLines={1}>{item.city}</Text>}
                    </View>
                </Pressable>
            ))}
        </Row>
    </View>
);

// Spacing: a section header brings 16 of its own, so 8 more gives 24 between sections
const styles = StyleSheet.create({
    tools: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.sm },
    tool: { flex: 1, alignItems: 'center', gap: spacing.sm },
    toolIcon: {
        width: 56, height: 56, borderRadius: radius.card, backgroundColor: '#F1F6F1',
        alignItems: 'center', justifyContent: 'center',
    },
    toolLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
    pressed: { opacity: 0.75 },
    section: { paddingTop: spacing.sm },
    scroll: { marginHorizontal: -spacing.lg },
    row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, gap: spacing.md },
    city: {
        width: 130, minHeight: 90, padding: spacing.md, justifyContent: 'space-between', gap: spacing.sm,
        backgroundColor: colors.card, borderRadius: radius.card, ...shadow,
    },
    cityName: { fontSize: 14, fontWeight: '700', color: colors.text },
    small: { fontSize: 12, color: colors.textSecondary },
    pill: {
        minHeight: 44, paddingHorizontal: spacing.lg, justifyContent: 'center', borderRadius: radius.pill,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    },
    pillText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    recent: { width: 148, backgroundColor: colors.card, borderRadius: radius.card, overflow: 'hidden', ...shadow },
    recentImage: { height: 92, backgroundColor: colors.placeholder },
    recentBody: { padding: spacing.sm, gap: 2 },
    recentPrice: { fontSize: 13, fontWeight: '800', color: colors.text },
    recentTitle: { fontSize: 12, color: colors.text },
});

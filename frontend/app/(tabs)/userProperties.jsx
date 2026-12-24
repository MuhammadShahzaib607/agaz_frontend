import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TabBackButton from '../../components/TabBackButton';
import { MessageState } from '../../components/home/Sections';
import { colors, radius, spacing } from '../../components/home/theme';
import FilterChips from '../../components/listings/FilterChips';
import ListingActionsSheet from '../../components/listings/ListingActionsSheet';
import ListingCard from '../../components/listings/ListingCard';
import ListingSkeleton from '../../components/listings/ListingSkeleton';
import SummaryCards from '../../components/listings/SummaryCards';
import useMyListings from '../../components/listings/useMyListings';
import { useLikeSummary } from '../../components/likes/likesStore';

const EMPTY_FILTER_TITLES = {
    Verified: 'No verified listings yet',
    Unverified: 'No unverified listings',
};

const UserProperties = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [filter, setFilter] = useState('All');
    const [refreshing, setRefreshing] = useState(false);
    const [menu, setMenu] = useState({ visible: false, property: null });

    const goToLogin = useCallback(() => {
        // Drop every screen first so no tab keeps this user's data
        if (router.canDismiss()) router.dismissAll();
        router.replace('/login');
    }, [router]);

    const { items, error, deletingIds, load, remove } = useMyListings(goToLogin);
    useLikeSummary(items);

    // Runs on first open and every time the tab (or the edit screen) is left and returned to
    useFocusEffect(useCallback(() => { load(); }, [load]));

    const refresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const confirmDelete = (property) => {
        Alert.alert(
            'Delete Property',
            `Delete "${property.title}"? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const message = await remove(property._id);
                        if (message) Alert.alert('Could not delete', message);
                    },
                },
            ]
        );
    };

    const verified = items?.filter((property) => property.isVerified === true) ?? [];
    const unverified = items?.filter((property) => property.isVerified !== true) ?? [];
    const counts = items && { total: items.length, verified: verified.length, unverified: unverified.length };
    const visible = filter === 'Verified' ? verified : filter === 'Unverified' ? unverified : items ?? [];

    const viewDetails = (id) => router.push({ pathname: '/propertyDetails', params: { id } });

    const closeMenu = () => setMenu((current) => ({ ...current, visible: false }));

    const selectAction = (action, property) => {
        closeMenu();
        if (action === 'edit') router.push({ pathname: '/editProperty', params: { id: property._id } });
        else if (action === 'view') viewDetails(property._id);
        else confirmDelete(property);
    };

    const errorState = (
        <MessageState
            icon="cloud-offline-outline"
            title={items ? 'Could not refresh your listings' : 'Could not load your listings'}
            message={error}
            actionLabel="Retry"
            onAction={load}
        />
    );

    let empty;
    if (!items) {
        empty = error ? errorState : (
            <View style={styles.skeletons}>
                <ListingSkeleton />
                <ListingSkeleton />
                <ListingSkeleton />
            </View>
        );
    } else if (items.length === 0) {
        empty = (
            <MessageState
                icon="home-outline"
                title="You haven't posted any property yet"
                actionLabel="Post Property"
                onAction={() => router.push('/listProperty')}
            />
        );
    } else {
        empty = <MessageState icon="funnel-outline" title={EMPTY_FILTER_TITLES[filter]} />;
    }

    const header = (
        <View style={styles.header}>
            <View style={styles.titleRow}>
                <TabBackButton />
                <Text style={styles.heading} accessibilityRole="header">My Listings</Text>
                <Pressable
                    style={({ pressed }) => [styles.addTouch, pressed && styles.pressed]}
                    onPress={() => router.push('/listProperty')}
                    accessibilityRole="button"
                    accessibilityLabel="Add property"
                >
                    <View style={styles.addPill}>
                        <Text style={styles.addText}>+ Add</Text>
                    </View>
                </Pressable>
            </View>
            <SummaryCards counts={counts} />
            <View style={styles.filters}>
                <FilterChips value={filter} onChange={setFilter} />
            </View>
            {/* A failed refresh keeps the old list, but says so */}
            {!!items && !!error && <View style={styles.refreshError}>{errorState}</View>}
        </View>
    );

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <FlatList
                data={visible}
                keyExtractor={(property) => property._id}
                renderItem={({ item }) => (
                    <ListingCard
                        property={item}
                        isDeleting={deletingIds.includes(item._id)}
                        onPress={viewDetails}
                        onMenu={(property) => setMenu({ visible: true, property })}
                    />
                )}
                extraData={deletingIds}
                ItemSeparatorComponent={Separator}
                ListHeaderComponent={header}
                ListEmptyComponent={empty}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={(
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refresh}
                        colors={[colors.primary]}
                        tintColor={colors.primary}
                    />
                )}
            />
            <ListingActionsSheet
                visible={menu.visible}
                property={menu.property}
                onClose={closeMenu}
                onSelect={selectAction}
            />
        </View>
    );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    header: { paddingTop: spacing.md, marginBottom: spacing.sm },
    titleRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        gap: spacing.sm, marginBottom: spacing.md,
    },
    heading: { flex: 1, fontSize: 24, fontWeight: '700', color: colors.text },
    // 44 high for touch; the pill inside looks 36 high
    addTouch: { minHeight: 44, justifyContent: 'center' },
    addPill: {
        minHeight: 36, paddingHorizontal: spacing.lg, borderRadius: radius.pill,
        alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight,
    },
    addText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    pressed: { opacity: 0.85 },
    // The chips' 44 high touch area adds 4 above and below the visible chip
    filters: { marginTop: spacing.md },
    refreshError: { marginTop: spacing.sm },
    skeletons: { gap: spacing.md },
    separator: { height: spacing.md },
});

export default UserProperties;

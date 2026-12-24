import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, BackHandler, FlatList, Keyboard, Pressable, RefreshControl, ScrollView,
    StyleSheet, Text, View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TabBackButton from '../../components/TabBackButton';
import Chip from '../../components/explore/Chip';
import FilterSheet from '../../components/explore/FilterSheet';
import { activeChips, EMPTY_FILTERS } from '../../components/explore/filters';
import useExploreRequest from '../../components/explore/useExploreRequest';
import usePagedProperties from '../../components/explore/usePagedProperties';
import PropertyCard from '../../components/home/PropertyCard';
import SearchBar from '../../components/home/SearchBar';
import { MessageState, SkeletonCard } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import { loadSaved } from '../../components/home/useSavedProperties';
import { useLikeSummary } from '../../components/likes/likesStore';

const PURPOSES = [
    { label: 'All', value: '' },
    { label: 'For Sale', value: 'For Sale' },
    { label: 'For Rent', value: 'For Rent' },
];
const TYPES = ['House', 'Apartment', 'Plot', 'Commercial', 'Office'];

// Filters asked for by the screen that opened Explore (city or budget on Home)
const presetFilters = ({ city, minPrice, maxPrice, purpose }) => ({
    ...EMPTY_FILTERS,
    city: city ?? '',
    minPrice: minPrice ?? '',
    maxPrice: maxPrice ?? '',
    purpose: purpose ?? '',
});

const AllProperties = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const listRef = useRef(null);
    const inputRef = useRef(null);

    const params = useLocalSearchParams();
    const [filters, setFilters] = useState(() => presetFilters(params));
    const [applied, setApplied] = useState(params.at); // which opening the filters came from
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState('');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Opened again with new params: they replace the filters and any search
    if (params.at && params.at !== applied) {
        setApplied(params.at);
        setFilters(presetFilters(params));
        setQuery('');
        setSearch('');
        setSheetOpen(false);
    }
    useEffect(() => { listRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [applied]);

    const goToLogin = useCallback(() => {
        // Drop every screen first so no tab keeps this user's data
        if (router.canDismiss()) router.dismissAll();
        router.replace('/login');
    }, [router]);

    const { request, forgetSearch } = useExploreRequest(filters, search);
    const list = usePagedProperties(request, goToLogin);
    useLikeSummary(list.items);

    useFocusEffect(useCallback(() => { loadSaved(); }, []));

    const openDetails = useCallback((id) => router.push({ pathname: '/propertyDetails', params: { id } }), [router]);

    const toTop = () => listRef.current?.scrollToOffset({ offset: 0, animated: false });

    const changeFilters = (changes) => {
        toTop();
        setFilters((current) => ({ ...current, ...changes }));
    };

    const clearSearch = useCallback(() => {
        setQuery('');
        setSearch('');
        inputRef.current?.blur();
        Keyboard.dismiss();
    }, []);

    const clearAll = () => {
        toTop();
        setFilters(EMPTY_FILTERS);
        clearSearch();
    };

    const submitSearch = (text) => {
        // The server reads each word as a regular expression
        const term = text.replace(/[.*+?^${}()|[\]\\]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!term) return;
        inputRef.current?.blur();
        Keyboard.dismiss();
        toTop();
        if (term === search) {
            forgetSearch();
            list.reload();
        } else {
            setSearch(term);
        }
    };

    const changeQuery = (text) => {
        setQuery(text);
        if (!text) setSearch('');
    };

    const applySheet = (next) => {
        setSheetOpen(false);
        clearSearch();
        changeFilters(next);
    };

    // Android back leaves the search results first
    useFocusEffect(useCallback(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (!search) return false;
            clearSearch();
            return true;
        });
        return () => subscription.remove();
    }, [search, clearSearch]));

    const refresh = async () => {
        setRefreshing(true);
        forgetSearch();
        await Promise.all([list.reload({ silent: true }), loadSaved()]);
        setRefreshing(false);
    };

    const retry = () => {
        forgetSearch();
        list.reload();
    };

    const chips = activeChips(filters);
    const filtered = chips.length > 0 || !!filters.purpose || !!filters.propertyType;

    const header = (
        <View>
            {chips.length > 0 && (
                <View style={styles.active}>
                    {chips.map((chip) => (
                        <Chip key={chip.key} label={chip.label} removable onPress={() => changeFilters(chip.clear)} />
                    ))}
                    <Pressable
                        style={styles.clearAll}
                        onPress={() => changeFilters(EMPTY_FILTERS)}
                        accessibilityRole="button"
                    >
                        <Text style={styles.clearAllText}>Clear all</Text>
                    </Pressable>
                </View>
            )}
            {list.status === 'ready' && list.total !== null && list.total > 0 && (
                <Text style={styles.count}>{list.total} {list.total === 1 ? 'property' : 'properties'}</Text>
            )}
            {list.stale && (
                <View style={styles.stale}>
                    <MessageState icon="cloud-offline-outline" title="Could not refresh" actionLabel="Retry" onAction={retry} />
                </View>
            )}
        </View>
    );

    let empty;
    if (list.status === 'loading') {
        empty = (
            <View style={styles.skeletons}>
                <SkeletonCard />
                <SkeletonCard />
            </View>
        );
    } else if (list.status === 'error') {
        empty = (
            <MessageState
                icon="cloud-offline-outline"
                title={search ? 'Search failed' : 'Could not load properties'}
                message="Check your connection and try again."
                actionLabel="Retry"
                onAction={retry}
            />
        );
    } else {
        empty = (
            <MessageState
                icon="search-outline"
                title="No properties found"
                actionLabel={filtered ? 'Clear filters' : search ? 'Clear search' : undefined}
                onAction={clearAll}
            />
        );
    }

    let footer = null;
    if (list.more === 'loading') {
        footer = <ActivityIndicator style={styles.footer} color={colors.primary} />;
    } else if (list.more === 'error') {
        footer = (
            <View style={styles.footer}>
                <MessageState icon="cloud-offline-outline" title="Could not load more" actionLabel="Retry" onAction={list.retryMore} />
            </View>
        );
    }

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />

            <View style={styles.top}>
                <View style={styles.headingRow}>
                    <TabBackButton />
                    <Text style={styles.heading} accessibilityRole="header">Explore</Text>
                </View>
                <View style={styles.searchRow}>
                    <View style={styles.search}>
                        <SearchBar
                            inputRef={inputRef}
                            value={query}
                            onChangeText={changeQuery}
                            onSubmit={submitSearch}
                            onClear={clearSearch}
                            showClear={!!query}
                        />
                    </View>
                    <Pressable
                        style={styles.filterButton}
                        onPress={() => { Keyboard.dismiss(); setSheetOpen(true); }}
                        accessibilityRole="button"
                        accessibilityLabel={chips.length ? `Filters, ${chips.length} active` : 'Filters'}
                    >
                        <Ionicons name="options-outline" size={24} color="#FFFFFF" />
                        {chips.length > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText} allowFontScaling={false}>{chips.length}</Text>
                            </View>
                        )}
                    </Pressable>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    style={styles.typeScroll}
                    contentContainerStyle={styles.typeRow}
                >
                    {PURPOSES.map((option) => (
                        <Chip
                            key={option.label}
                            label={option.label}
                            active={filters.purpose === option.value}
                            onPress={() => changeFilters({ purpose: option.value })}
                        />
                    ))}
                    <View style={styles.divider} />
                    {TYPES.map((type) => (
                        <Chip
                            key={type}
                            label={type}
                            active={filters.propertyType === type}
                            // Tapping the selected type again clears it
                            onPress={() => changeFilters({ propertyType: filters.propertyType === type ? '' : type })}
                        />
                    ))}
                </ScrollView>
            </View>

            <FlatList
                ref={listRef}
                data={list.items}
                keyExtractor={(property) => property._id}
                renderItem={({ item }) => (
                    <PropertyCard
                        property={item}
                        onPress={openDetails}
                    />
                )}
                ItemSeparatorComponent={Separator}
                ListHeaderComponent={header}
                ListEmptyComponent={empty}
                ListFooterComponent={footer}
                onEndReached={list.loadMore}
                onEndReachedThreshold={0.6}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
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

            {sheetOpen && <FilterSheet filters={filters} onClose={() => setSheetOpen(false)} onApply={applySheet} />}
        </View>
    );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    top: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },
    headingRow: { flexDirection: 'row', alignItems: 'center' },
    heading: { fontSize: 24, fontWeight: '700', color: colors.text },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    search: { flex: 1 },
    filterButton: {
        width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
    },
    badge: {
        position: 'absolute', top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
        backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    },
    badgeText: { fontSize: 11, fontWeight: '700', color: colors.primary },
    // Bleeds to the screen edges so chips scroll under the screen padding
    typeScroll: { flexGrow: 0, marginHorizontal: -spacing.lg },
    typeRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
    divider: { width: 1, height: 24, backgroundColor: '#E3E8E3' },
    content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
    active: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm },
    clearAll: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.xs },
    clearAllText: { fontSize: 13, fontWeight: '700', color: colors.primary },
    count: { fontSize: 13, color: '#777777', marginBottom: spacing.sm },
    stale: { marginBottom: spacing.md },
    skeletons: { gap: spacing.md },
    separator: { height: spacing.md },
    footer: { marginTop: spacing.md },
});

export default AllProperties;

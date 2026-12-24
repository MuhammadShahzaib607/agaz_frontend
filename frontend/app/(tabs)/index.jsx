import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    BackHandler, FlatList, Keyboard, RefreshControl, ScrollView, StyleSheet, View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import axios from 'axios';

import { BASE_URL } from '../utils/constants';
import NoInternetScreen from '../components/NoInternetScreen';
import { getAuthConfig } from '../../components/home/api';
import { BrowseByBudget, BrowseByCity, QuickTools, RecentlyViewed } from '../../components/home/Discovery';
import { CategoryChips, PurposeSwitch } from '../../components/home/Filters';
import HomeHeader from '../../components/home/HomeHeader';
import PropertyCard, { FEATURED_CARD_WIDTH } from '../../components/home/PropertyCard';
import SearchBar, { RecentSearches } from '../../components/home/SearchBar';
import { MessageState, PostBanner, SectionHeader, SkeletonCard } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import useDiscovery from '../../components/home/useDiscovery';
import usePropertyList from '../../components/home/usePropertyList';
import { loadSaved } from '../../components/home/useSavedProperties';
import { useLikeSummary } from '../../components/likes/likesStore';

const MAX_RECENT_SEARCHES = 8;

const fetchFeatured = async (config) => {
    const response = await axios.get(`${BASE_URL}/property/featured-properties`, config);
    const data = response.data.data;
    if (!Array.isArray(data)) throw new Error('Unexpected featured response');
    return data.filter(Boolean).reverse(); // filter() returns a copy, safe to reverse
};

const Home = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const inputRef = useRef(null);

    const [user, setUser] = useState(null);
    const [userFailed, setUserFailed] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const [query, setQuery] = useState('');
    const [searchFocused, setSearchFocused] = useState(false);
    const [activeSearch, setActiveSearch] = useState(null);

    const [purpose, setPurpose] = useState(null);
    const [category, setCategory] = useState(null);

    const goToLogin = useCallback(() => {
        // Drop every screen first so no tab keeps the previous user's data
        if (router.canDismiss()) router.dismissAll();
        router.replace('/login');
    }, [router]);

    const loadUser = useCallback(async () => {
        try {
            const config = await getAuthConfig();
            if (!config) return goToLogin();

            const response = await axios.get(`${BASE_URL}/auth/get-me`, config);
            if (!response.data.success) throw new Error(response.data.message);
            setUser(response.data.data);
            setUserFailed(false);
        } catch (error) {
            if (error.response?.status === 401) {
                await AsyncStorage.removeItem('userToken');
                goToLogin();
                return;
            }
            console.warn('Profile load failed:', error.message);
            setUserFailed(true);
        }
    }, [goToLogin]);

    const exploreRequest = useCallback(async (config) => {
        const params = { page: 1, limit: 10 };
        if (purpose) params.purpose = purpose;
        if (category) params.propertyType = category;

        const response = await axios.get(`${BASE_URL}/property/all`, { ...config, params });
        const properties = response.data.data.properties.filter(Boolean);
        // Server support for these two filters is unconfirmed, so check the items too. The
        // endpoint currently omits both fields: only a value that is present and different
        // counts as a mismatch.
        const differs = (value, wanted) => !!wanted && !!value && value !== wanted;
        const matching = properties.filter((property) => (
            !differs(property.purpose, purpose) && !differs(property.propertyType, category)
        ));
        if (__DEV__ && matching.length !== properties.length) {
            console.warn(
                `/property/all ignored a filter: ${properties.length - matching.length} of ${properties.length} items do not match`,
                params
            );
        }
        return matching;
    }, [purpose, category]);

    const searchRequest = useMemo(() => {
        if (!activeSearch) return null;
        return async (config) => {
            const response = await axios.post(`${BASE_URL}/property/search-properties`, { search: activeSearch }, config);
            const data = response.data.data;
            if (!Array.isArray(data)) throw new Error('Unexpected search response');
            return data.filter(Boolean);
        };
    }, [activeSearch]);

    const featured = usePropertyList(fetchFeatured);
    const explore = usePropertyList(exploreRequest);
    const search = usePropertyList(searchRequest);
    useLikeSummary(featured.items);
    useLikeSummary(explore.items);
    useLikeSummary(search.items);
    // Loaded only after the main content, so Home opens as fast as before
    const discovery = useDiscovery(featured.status !== 'loading' && explore.status !== 'loading');

    const reloadAll = (options) => Promise.all([
        loadUser(),
        loadSaved(),
        discovery.reload(),
        ...(activeSearch ? [search.reload(options)] : [featured.reload(options), explore.reload(options)]),
    ]);

    // Listeners registered once always call the latest reloadAll through this ref
    const reloadRef = useRef(reloadAll);
    useEffect(() => { reloadRef.current = reloadAll; });

    // On return to this tab: refresh quietly (a new listing, an edited profile, saved hearts)
    const hasFocused = useRef(false);
    useFocusEffect(useCallback(() => {
        if (hasFocused.current) {
            reloadRef.current({ silent: true });
        } else {
            hasFocused.current = true; // lists already load on mount
            loadUser();
            loadSaved();
        }
    }, [loadUser]));

    useEffect(() => {
        let wasOffline = false;
        return NetInfo.addEventListener((state) => {
            const offline = state.isConnected === false; // null means "not known yet"
            setIsOffline(offline);
            if (wasOffline && !offline) reloadRef.current();
            wasOffline = offline;
        });
    }, []);

    // The server records searches, so fetch the history again after each one
    useEffect(() => {
        if (activeSearch && search.status === 'ready') loadUser();
    }, [activeSearch, search.status, loadUser]);

    // Closing the keyboard also closes the recent searches list
    useEffect(() => {
        const subscription = Keyboard.addListener('keyboardDidHide', () => inputRef.current?.blur());
        return () => subscription.remove();
    }, []);

    const clearSearch = useCallback(() => {
        setQuery('');
        setActiveSearch(null);
        inputRef.current?.blur();
        Keyboard.dismiss();
    }, []);

    // Android back leaves the search results before it leaves the app
    useFocusEffect(useCallback(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (!activeSearch) return false;
            clearSearch();
            return true;
        });
        return () => subscription.remove();
    }, [activeSearch, clearSearch]));

    const submitSearch = (text) => {
        const term = text.trim();
        if (!term) return;

        setQuery(term);
        inputRef.current?.blur();
        Keyboard.dismiss();
        if (term === activeSearch) search.reload();
        else setActiveSearch(term);
    };

    const changeQuery = (text) => {
        setQuery(text);
        if (!text) setActiveSearch(null);
    };

    const recentSearches = useMemo(() => {
        const saved = Array.isArray(user?.savedSearch) ? [...user.savedSearch].reverse() : [];
        const terms = saved.filter((term) => typeof term === 'string' && term.trim());
        return [...new Set(terms)].slice(0, MAX_RECENT_SEARCHES);
    }, [user]);

    const refresh = async () => {
        setRefreshing(true);
        await reloadAll({ silent: true });
        setRefreshing(false);
    };

    const retryConnection = async () => {
        const state = await NetInfo.fetch();
        if (state.isConnected === false) return;
        setIsOffline(false);
        reloadRef.current();
    };

    const openDetails = useCallback((id) => router.push({ pathname: '/propertyDetails', params: { id } }), [router]);

    // `at` makes Explore apply the same choice again after it was removed there
    const explorePreset = (preset) => router.push({ pathname: '/allProperties', params: { ...preset, at: String(Date.now()) } });

    const renderCard = (property, layout) => (
        <PropertyCard
            property={property}
            layout={layout}
            onPress={openDetails}
        />
    );

    if (isOffline) return <NoInternetScreen onRetry={retryConnection} />;

    const list = activeSearch ? search : explore;
    const showFeatured = !activeSearch && !(featured.status === 'ready' && featured.items.length === 0);

    const header = (
        <View>
            <HomeHeader user={user} onPressAvatar={() => router.push('/profile')} />

            {userFailed && (
                <View style={styles.block}>
                    <MessageState
                        icon="person-circle-outline"
                        title="Could not load your profile"
                        actionLabel="Retry"
                        onAction={loadUser}
                    />
                </View>
            )}

            <SearchBar
                inputRef={inputRef}
                value={query}
                onChangeText={changeQuery}
                onSubmit={submitSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onClear={clearSearch}
                showClear={!!query || searchFocused}
            />
            {searchFocused && recentSearches.length > 0 && (
                <RecentSearches items={recentSearches} onSelect={submitSearch} />
            )}

            {activeSearch ? (
                <SectionHeader title={`Results for "${activeSearch}"`} />
            ) : (
                <>
                    <View style={styles.filters}>
                        <PurposeSwitch value={purpose} onChange={setPurpose} />
                        <CategoryChips value={category} onChange={setCategory} />
                    </View>

                    <QuickTools onOpen={(route) => router.push(route)} />

                    {showFeatured && (
                        <>
                            <SectionHeader
                                title="Featured Properties"
                                actionLabel="See all"
                                onAction={() => router.push('/allProperties')}
                            />
                            {featured.status === 'error' ? (
                                <MessageState
                                    icon="cloud-offline-outline"
                                    title="Could not load featured properties"
                                    actionLabel="Retry"
                                    onAction={() => featured.reload()}
                                />
                            ) : (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    keyboardShouldPersistTaps="handled"
                                    snapToInterval={FEATURED_CARD_WIDTH + spacing.md}
                                    decelerationRate="fast"
                                    style={styles.featuredScroll}
                                    contentContainerStyle={styles.featuredRow}
                                >
                                    {featured.status === 'loading' ? (
                                        <>
                                            <SkeletonCard width={FEATURED_CARD_WIDTH} />
                                            <SkeletonCard width={FEATURED_CARD_WIDTH} />
                                        </>
                                    ) : (
                                        featured.items.map((property) => (
                                            <React.Fragment key={property._id}>
                                                {renderCard(property, 'featured')}
                                            </React.Fragment>
                                        ))
                                    )}
                                </ScrollView>
                            )}
                        </>
                    )}

                    {(discovery.cities.length > 0 || discovery.count > 0) && (
                        <View style={styles.browse}>
                            {discovery.cities.length > 0 && (
                                <BrowseByCity
                                    cities={discovery.cities}
                                    showCounts={discovery.complete}
                                    onSelect={(city) => explorePreset({ city })}
                                />
                            )}
                            {discovery.count > 0 && (
                                <BrowseByBudget rent={purpose === 'For Rent'} onSelect={explorePreset} />
                            )}
                        </View>
                    )}

                    <SectionHeader
                        title="Explore Properties"
                        actionLabel="View all"
                        onAction={() => router.push('/allProperties')}
                    />
                </>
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
                title={activeSearch ? 'Search failed' : 'Could not load properties'}
                message="Check your connection and try again."
                actionLabel="Retry"
                onAction={() => list.reload()}
            />
        );
    } else if (activeSearch) {
        empty = (
            <MessageState
                icon="search-outline"
                title="No properties found"
                message="Try another area, society or city."
                actionLabel="Clear search"
                onAction={clearSearch}
            />
        );
    } else {
        empty = (
            <MessageState
                icon="home-outline"
                title="Nothing here yet"
                message={purpose || category
                    ? 'None of the latest properties match these filters.'
                    : 'New listings will appear here.'}
                actionLabel={purpose || category ? 'Reset filters' : undefined}
                onAction={() => {
                    setPurpose(null);
                    setCategory(null);
                }}
            />
        );
    }

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <FlatList
                data={list.status === 'ready' ? list.items : []}
                keyExtractor={(property) => property._id}
                renderItem={({ item }) => renderCard(item, 'list')}
                ItemSeparatorComponent={Separator}
                ListHeaderComponent={header}
                ListEmptyComponent={empty}
                ListFooterComponent={activeSearch ? null : (
                    <>
                        {discovery.recent.length > 0 && (
                            <RecentlyViewed items={discovery.recent} onOpen={openDetails} onClear={discovery.clear} />
                        )}
                        <PostBanner onPress={() => router.push('/listProperty')} />
                    </>
                )}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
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
        </View>
    );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    block: { marginBottom: spacing.md },
    filters: { marginTop: spacing.lg },
    browse: { marginBottom: spacing.sm },
    featuredScroll: { marginHorizontal: -spacing.lg },
    // Vertical padding keeps the card shadows from being clipped
    featuredRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, gap: spacing.md },
    skeletons: { gap: spacing.md },
    separator: { height: spacing.md },
});

export default Home;

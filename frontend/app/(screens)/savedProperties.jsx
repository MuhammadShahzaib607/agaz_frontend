import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import GridCard, { cardStyle, createDetailsCache } from '../../components/collection/GridCard';
import { useLikedList, useSavedList } from '../../components/collection/useCollection';
import { MessageState } from '../../components/home/Sections';
import { colors, radius, shadow, spacing } from '../../components/home/theme';
import { flushSaved, restoreSaved, toggleSaved, useSavedMembers } from '../../components/home/useSavedProperties';
import {
    flushLikes, likedDelta, restoreLike, toggleLike, useLikedMembers, useLikeSummary,
} from '../../components/likes/likesStore';

const GAP = 12;
const UNDO_MS = 4000;

const SIDES = [
    {
        key: 'saved', label: 'Saved', icon: 'bookmark', toggle: toggleSaved, restore: restoreSaved,
        emptyIcon: 'bookmark-outline', emptyTitle: 'No saved properties yet', emptyText: 'Tap the bookmark on a property to keep it here',
        errorTitle: 'Could not load saved properties',
    },
    {
        key: 'liked', label: 'Liked', icon: 'heart', toggle: toggleLike, restore: restoreLike,
        emptyIcon: 'heart-outline', emptyTitle: 'No liked properties yet', emptyText: 'Tap the heart on a property you love',
        errorTitle: 'Could not load liked properties',
    },
];

const Skeleton = ({ width }) => (
    <View style={styles.skeletons} accessibilityLabel="Loading">
        {[0, 1, 2, 3].map((key) => (
            <View key={key} style={[cardStyle, { width }]}>
                <View style={styles.skeletonPhoto} />
                <View style={styles.skeletonBody}>
                    <View style={[styles.skeletonLine, { width: '70%' }]} />
                    <View style={[styles.skeletonLine, { width: '90%' }]} />
                    <View style={[styles.skeletonLine, { width: '50%' }]} />
                </View>
            </View>
        ))}
    </View>
);

const MyCollection = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const cardWidth = (width - spacing.lg * 2 - GAP) / 2;
    const { tab } = useLocalSearchParams();

    const [active, setActive] = useState(tab === 'liked' ? 'liked' : 'saved');
    const [refreshing, setRefreshing] = useState(false);
    const [removed, setRemoved] = useState(null); // { side, id }, while Undo is offered
    const [cache, setCache] = useState(createDetailsCache);
    const timer = useRef(null);
    const opened = useRef(false);

    const saved = useSavedList();
    const liked = useLikedList();
    // The server's lists with every tap made anywhere in the app applied on top
    const savedMembers = useSavedMembers(saved.items);
    const likedMembers = useLikedMembers(liked.items);
    const visible = {
        saved: saved.status === 'ready' ? savedMembers : [],
        liked: liked.status === 'ready' ? likedMembers : [],
    };
    useLikeSummary(visible.saved);
    useLikeSummary(visible.liked);
    const lists = { saved, liked };
    const counts = {
        saved: saved.status === 'ready' ? visible.saved.length : null,
        liked: liked.status === 'ready' ? Math.max(visible.liked.length, liked.total + likedDelta(liked.since)) : null,
    };

    const { load: loadSaved } = saved;
    const { load: loadLiked, loadMore } = liked;

    // On opening, and again on return from a property
    useFocusEffect(useCallback(() => {
        loadSaved();
        loadLiked({ keep: opened.current });
        opened.current = true;
        return () => setRemoved(null);
    }, [loadSaved, loadLiked]));

    // Closing the screen sends any tap still waiting
    useEffect(() => () => {
        clearTimeout(timer.current);
        flushSaved();
        flushLikes();
    }, []);

    // Everything loaded was removed, but there are more on the server
    const emptied = liked.status === 'ready' && liked.more === 'idle' && !liked.failed
        && visible.liked.length === 0 && counts.liked > 0;
    useEffect(() => { if (emptied) loadMore(); }, [emptied, loadMore]);

    const open = useCallback((id) => router.push({ pathname: '/propertyDetails', params: { id } }), [router]);

    // The card has faded out: take it off the list and offer Undo
    const remove = useCallback((side, property) => {
        SIDES.find((option) => option.key === side).toggle(property._id, property);
        setRemoved({ side, id: property._id });
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setRemoved(null), UNDO_MS);
    }, []);

    // Read safely up front: the React Compiler evaluates these even while nothing is removed
    const removedSide = removed?.side;
    const removedId = removed?.id;
    // Gone once the card is back, after Undo or a failed request
    const canUndo = !!removed
        && !visible[removedSide].some((item) => item._id === removedId);

    const undo = () => {
        clearTimeout(timer.current);
        SIDES.find((option) => option.key === removedSide).restore(removedId);
        setRemoved(null);
    };

    const refresh = async () => {
        setRefreshing(true);
        setCache(createDetailsCache());
        await (active === 'saved' ? loadSaved() : loadLiked());
        setRefreshing(false);
    };

    const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

    const renderList = (side) => {
        const list = lists[side.key];
        const items = visible[side.key];
        const shown = side.key === active;
        const error = (
            <MessageState
                icon="cloud-offline-outline"
                title={side.errorTitle}
                message="Check your connection and try again."
                actionLabel="Retry"
                onAction={() => list.load()}
            />
        );

        let empty;
        if (list.status === 'loading' || (side.key === 'liked' && counts.liked > 0 && !liked.failed && (liked.more === 'idle' || liked.more === 'loading'))) {
            empty = <Skeleton width={cardWidth} />;
        } else if (list.status === 'error') {
            empty = error;
        } else {
            empty = (
                <MessageState
                    icon={side.emptyIcon}
                    title={side.emptyTitle}
                    message={side.emptyText}
                    actionLabel="Explore Properties"
                    onAction={() => router.dismissTo('/allProperties')}
                />
            );
        }

        let footer = null;
        if (list.more === 'loading') {
            footer = <ActivityIndicator style={styles.footer} color={colors.primary} />;
        } else if (list.more === 'error') {
            footer = (
                <View style={styles.footer}>
                    <MessageState icon="cloud-offline-outline" title="Could not load more" actionLabel="Retry" onAction={loadMore} />
                </View>
            );
        }

        return (
            // Both lists stay laid out, so each keeps its own scroll position
            <View
                key={side.key}
                style={[styles.layer, !shown && styles.hidden]}
                aria-hidden={!shown}
            >
                <FlatList
                    data={items}
                    numColumns={2}
                    keyExtractor={(property) => property._id}
                    renderItem={({ item }) => (
                        <GridCard
                            property={item}
                            side={side.key}
                            width={cardWidth}
                            cache={cache}
                            onOpen={open}
                            onRemove={remove}
                        />
                    )}
                    extraData={cache}
                    columnWrapperStyle={styles.row}
                    ListHeaderComponent={list.failed ? <View style={styles.stale}>{error}</View> : null}
                    ListEmptyComponent={empty}
                    ListFooterComponent={footer}
                    onEndReached={side.key === 'liked' && liked.more === 'idle' ? loadMore : undefined}
                    onEndReachedThreshold={0.5}
                    contentContainerStyle={[
                        styles.content,
                        // Room for the Undo bar, so it never covers the last row
                        { paddingBottom: insets.bottom + spacing.lg + (canUndo ? 64 : 0) },
                    ]}
                    showsVerticalScrollIndicator={false}
                    refreshControl={(
                        <RefreshControl
                            refreshing={shown && refreshing}
                            onRefresh={refresh}
                            colors={[colors.primary]}
                            tintColor={colors.primary}
                        />
                    )}
                />
            </View>
        );
    };

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />

            <View style={styles.header}>
                <Pressable style={styles.back} onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </Pressable>
                <Text style={styles.heading} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.4}>
                    My Collection
                </Text>
            </View>

            <View style={styles.switch}>
                {SIDES.map((side) => {
                    const selected = side.key === active;
                    const tint = selected ? '#FFFFFF' : colors.textSecondary;
                    const count = counts[side.key];
                    return (
                        <Pressable
                            key={side.key}
                            style={[styles.segment, selected && styles.segmentActive]}
                            onPress={() => setActive(side.key)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                        >
                            <Ionicons name={selected ? side.icon : `${side.icon}-outline`} size={16} color={tint} />
                            <Text style={[styles.segmentText, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
                                {count === null ? side.label : `${side.label} (${count})`}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            <View style={styles.lists}>{SIDES.map(renderList)}</View>

            {canUndo && (
                <View style={[styles.toast, { bottom: insets.bottom + spacing.md }]} accessibilityLiveRegion="polite">
                    <Text style={styles.toastText} maxFontSizeMultiplier={1.4}>Removed</Text>
                    <Pressable style={styles.undo} onPress={undo} accessibilityRole="button">
                        <Text style={styles.undoText} maxFontSizeMultiplier={1.4}>Undo</Text>
                    </Pressable>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs, minHeight: 52 },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    heading: { flex: 1, fontSize: 22, fontWeight: '700', color: colors.text },
    switch: {
        flexDirection: 'row', marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.xs,
        backgroundColor: colors.card, borderRadius: radius.pill, ...shadow,
    },
    segment: {
        flex: 1, flexDirection: 'row', gap: 6, minHeight: 44, paddingHorizontal: spacing.sm,
        borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
    },
    segmentActive: { backgroundColor: colors.primary },
    segmentText: { flexShrink: 1, fontSize: 14, fontWeight: '600' },
    lists: { flex: 1 },
    layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    hidden: { opacity: 0, pointerEvents: 'none' },
    content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: GAP },
    row: { gap: GAP },
    stale: { marginBottom: spacing.xs },
    footer: { marginTop: spacing.xs },
    skeletons: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    skeletonPhoto: { width: '100%', aspectRatio: 4 / 5, backgroundColor: colors.placeholder },
    skeletonBody: { padding: spacing.sm, gap: spacing.sm, minHeight: 116 },
    skeletonLine: { height: 10, borderRadius: spacing.xs, backgroundColor: colors.placeholder },
    toast: {
        position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingLeft: spacing.lg, paddingRight: spacing.xs,
        backgroundColor: '#1A1A1A', borderRadius: 12,
    },
    toastText: { color: '#FFFFFF', fontSize: 14 },
    undo: { minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
    undoText: { color: '#A5D6A7', fontSize: 14, fontWeight: '700' },
});

export default MyCollection;

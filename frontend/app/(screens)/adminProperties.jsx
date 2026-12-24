import React, { useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator, Alert, FlatList, Keyboard, Linking, Pressable, RefreshControl, ScrollView,
    StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AdminCard from '../../components/admin/AdminCard';
import AdminSkeleton from '../../components/admin/AdminSkeleton';
import BottomSheet from '../../components/admin/BottomSheet';
import DeleteDialog from '../../components/admin/DeleteDialog';
import { FILTERS, matchesSearch, SORTS } from '../../components/admin/list';
import Summary from '../../components/admin/Summary';
import Toast from '../../components/admin/Toast';
import useAdminProperties from '../../components/admin/useAdminProperties';
import Chip from '../../components/explore/Chip';
import { MessageState } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import { useLikeSummary } from '../../components/likes/likesStore';

const MESSAGES = {
    isVerified: { true: 'Property verified', false: 'Property unverified' },
    isFeatured: { true: 'Property featured', false: 'Removed from featured' },
};

const AdminProperties = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const listRef = useRef(null);

    const [query, setQuery] = useState('');
    const [chosenFilter, setChosenFilter] = useState(null);
    const [initialFilter, setInitialFilter] = useState(null);
    const [sortKey, setSortKey] = useState('newest');
    const [sortOpen, setSortOpen] = useState(false);
    const [menu, setMenu] = useState({ visible: false, property: null, phone: null });
    const [doomed, setDoomed] = useState(null); // listing awaiting delete confirmation
    const [deleteError, setDeleteError] = useState(null);
    const [toast, setToast] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const goToLogin = useCallback(() => {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/login');
    }, [router]);
    const goHome = useCallback(() => router.dismissTo('/'), [router]);

    const { allowed, items, error, busy, load, setFlag, remove, getPhone } = useAdminProperties(goToLogin, goHome);
    useLikeSummary(items);

    // Decided once, from the first complete load
    if (items && initialFilter === null) {
        setInitialFilter(items.some(FILTERS[0].matches) ? 'review' : 'all');
    }
    const filter = FILTERS.find(({ key }) => key === (chosenFilter ?? initialFilter)) ?? null;
    const sort = SORTS.find(({ key }) => key === sortKey);

    const counts = items && {
        total: items.length,
        review: items.filter(FILTERS[0].matches).length,
        verified: items.filter((item) => item.isVerified === true).length,
        featured: items.filter((item) => item.isFeatured === true).length,
    };

    // A card stays where it is until its request has finished
    const visible = items && filter
        ? items
            .filter((item) => (filter.matches(item)
                || busy.includes(`${item._id}:isVerified`) || busy.includes(`${item._id}:isFeatured`))
                && matchesSearch(item, query))
            .sort(sort.compare)
        : [];

    const change = useCallback(async function run(id, field, value, isUndo = false) {
        setToast(null);
        const result = await setFlag(id, field, value);
        if (!result) return;
        if (!result.ok) {
            Alert.alert('Could not update property', result.message);
            return;
        }
        setToast({
            message: MESSAGES[field][value],
            undo: isUndo ? undefined : () => run(id, field, !value, true),
        });
    }, [setFlag]);

    const verify = useCallback((property) => {
        if (property.isVerified !== true) {
            change(property._id, 'isVerified', true);
            return;
        }
        Alert.alert('Unverify this property?', `"${property.title}" will be hidden from buyers until it is verified again.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Unverify', onPress: () => change(property._id, 'isVerified', false) },
        ]);
    }, [change]);

    const feature = useCallback((property) => {
        change(property._id, 'isFeatured', property.isFeatured !== true);
    }, [change]);

    const open = useCallback((id) => router.push({ pathname: '/propertyDetails', params: { id } }), [router]);

    const openMenu = useCallback(async (property) => {
        Keyboard.dismiss();
        setMenu({ visible: true, property, phone: null });
        const phone = await getPhone(property._id);
        setMenu((current) => (current.property?._id === property._id ? { ...current, phone } : current));
    }, [getPhone]);

    const closeMenu = () => setMenu((current) => ({ ...current, visible: false }));

    const selectAction = (action) => {
        const { property, phone } = menu;
        closeMenu();
        if (action === 'view') open(property._id);
        if (action === 'call') {
            Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Could not start the call', phone));
        }
        if (action === 'delete') {
            setDeleteError(null);
            setDoomed(property);
        }
    };

    const confirmDelete = async () => {
        setDeleteError(null);
        const result = await remove(doomed._id);
        if (!result) return;
        if (!result.ok) {
            setDeleteError(result.message);
            return;
        }
        setDoomed(null);
        setToast({ message: 'Property deleted' });
    };

    const chooseFilter = (key) => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
        setChosenFilter(key);
    };

    const refresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const hideToast = useCallback(() => setToast(null), []);

    const errorState = (
        <MessageState
            icon="cloud-offline-outline"
            title={items ? 'Could not refresh' : 'Could not load properties'}
            message={error}
            actionLabel="Retry"
            onAction={refresh}
        />
    );

    let empty;
    if (!items) {
        empty = error ? errorState : <AdminSkeleton />;
    } else if (query.trim()) {
        empty = <MessageState icon="search-outline" title="No results for your search" />;
    } else if (filter) {
        empty = <MessageState icon={filter.key === 'review' ? 'checkmark-done-outline' : 'home-outline'} title={filter.empty} />;
    }

    const header = (
        <View style={styles.header}>
            <Summary counts={counts} />

            <View style={styles.searchRow}>
                <View style={styles.search}>
                    <Ionicons name="search" size={20} color={colors.inactive} />
                    <TextInput
                        style={styles.input}
                        value={query}
                        onChangeText={setQuery}
                        placeholder="Title, city, address or owner"
                        placeholderTextColor={colors.inactive}
                        accessibilityLabel="Search properties"
                        returnKeyType="search"
                        autoCorrect={false}
                    />
                    {!!query && (
                        <Pressable style={styles.clear} onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
                            <Ionicons name="close-circle" size={20} color={colors.inactive} />
                        </Pressable>
                    )}
                </View>
                <Pressable
                    style={styles.sort}
                    onPress={() => { Keyboard.dismiss(); setSortOpen(true); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Sort, ${sort.label}`}
                >
                    <Ionicons name="swap-vertical" size={22} color={colors.primary} />
                </Pressable>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.chipScroll}
                contentContainerStyle={styles.chipRow}
            >
                {FILTERS.map(({ key, label }) => (
                    <Chip key={key} label={label} active={filter?.key === key} onPress={() => chooseFilter(key)} />
                ))}
            </ScrollView>

            {/* A failed refresh keeps the old list, but says so */}
            {!!items && !!error && errorState}
        </View>
    );

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />

            <View style={styles.topBar}>
                <Pressable style={styles.iconButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </Pressable>
                <Text style={styles.heading} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.4}>
                    Manage Properties
                </Text>
                <Pressable
                    style={styles.iconButton}
                    onPress={refresh}
                    disabled={refreshing}
                    accessibilityRole="button"
                    accessibilityLabel="Refresh"
                >
                    {refreshing ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                        <Ionicons name="refresh" size={24} color={colors.text} />
                    )}
                </Pressable>
            </View>

            {/* Nothing from the list is shown until the admin check has passed */}
            {!allowed ? (
                <View style={styles.gate}>
                    {error ? errorState : <ActivityIndicator size="large" color={colors.primary} />}
                </View>
            ) : (
                <FlatList
                    ref={listRef}
                    data={visible}
                    keyExtractor={(property) => property._id}
                    renderItem={({ item }) => (
                        <AdminCard
                            property={item}
                            verifying={busy.includes(`${item._id}:isVerified`)}
                            featuring={busy.includes(`${item._id}:isFeatured`)}
                            deleting={busy.includes(`${item._id}:delete`)}
                            onOpen={open}
                            onVerify={verify}
                            onFeature={feature}
                            onMenu={openMenu}
                        />
                    )}
                    extraData={busy}
                    ItemSeparatorComponent={Separator}
                    ListHeaderComponent={header}
                    ListEmptyComponent={empty}
                    // Extra room while the message is showing, so it never hides the last buttons
                    contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg + (toast ? 64 : 0) }]}
                    initialNumToRender={6}
                    windowSize={9}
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
            )}

            {!!toast && <Toast toast={toast} bottom={insets.bottom + spacing.md} onHide={hideToast} />}

            <BottomSheet
                visible={sortOpen}
                title="Sort by"
                options={SORTS.map(({ key, label }) => ({ key, label, selected: key === sortKey }))}
                onSelect={(key) => {
                    setSortOpen(false);
                    listRef.current?.scrollToOffset({ offset: 0, animated: false });
                    setSortKey(key);
                }}
                onClose={() => setSortOpen(false)}
            />

            <BottomSheet
                visible={menu.visible}
                title={menu.property?.title}
                options={[
                    { key: 'view', label: 'View details', icon: 'eye-outline' },
                    ...(menu.phone ? [{ key: 'call', label: 'Call owner', icon: 'call-outline' }] : []),
                    { key: 'delete', label: 'Delete property', icon: 'trash-outline', danger: true },
                ]}
                onSelect={selectAction}
                onClose={closeMenu}
            />

            {doomed && (
                <DeleteDialog
                    property={doomed}
                    deleting={busy.includes(`${doomed._id}:delete`)}
                    error={deleteError}
                    onCancel={() => setDoomed(null)}
                    onDelete={confirmDelete}
                />
            )}
        </View>
    );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs, minHeight: 52 },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    heading: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.text, paddingHorizontal: spacing.xs },
    gate: { flex: 1, justifyContent: 'center', padding: spacing.lg },
    content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
    header: { gap: spacing.md, marginBottom: spacing.sm },
    searchRow: { flexDirection: 'row', gap: spacing.sm },
    search: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 50, paddingLeft: spacing.md,
        borderRadius: 12, borderWidth: 1, borderColor: '#E3E8E3', backgroundColor: colors.card,
    },
    input: { flex: 1, minHeight: 48, fontSize: 14, color: colors.text, paddingVertical: spacing.sm },
    clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    sort: {
        width: 50, minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: '#E3E8E3',
        backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
    },
    chipScroll: { flexGrow: 0, marginHorizontal: -spacing.lg },
    chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm },
    separator: { height: spacing.md },
});

export default AdminProperties;

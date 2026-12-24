import React, { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TabBackButton from '../../components/TabBackButton';
import { MessageState } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import InfoCard from '../../components/profile/InfoCard';
import MenuSection from '../../components/profile/MenuSection';
import ProfileSkeleton from '../../components/profile/ProfileSkeleton';
import UserCard from '../../components/profile/UserCard';
import useProfile from '../../components/profile/useProfile';
import { clearSession } from '../../components/sync/toggleSync';

const ProfileScreen = () => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [refreshing, setRefreshing] = useState(false);

    const goToLogin = useCallback(() => {
        // Unmount every screen so Back cannot return here and the next user starts with empty tabs
        if (router.canDismiss()) router.dismissAll();
        router.replace('/login');
    }, [router]);

    const { user, error, load, cancel } = useProfile(goToLogin);

    // The tab stays mounted, so reload on focus to show profile edits
    useFocusEffect(useCallback(() => { load(); }, [load]));

    const refresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const logout = async () => {
        cancel();
        await AsyncStorage.clear();
        clearSession();
        goToLogin();
    };

    const confirmLogout = () => {
        Alert.alert('Log out of your account?', undefined, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: logout },
        ]);
    };

    const properties = user && [
        ...(user.role === 'Buyer' ? [] : [
            { label: 'My Listings', icon: 'business-outline', onPress: () => router.push('/userProperties') },
            { label: 'Post a Property', icon: 'add-circle-outline', onPress: () => router.push('/listProperty') },
        ]),
        { label: 'Saved Properties', icon: 'bookmark-outline', onPress: () => router.push({ pathname: '/savedProperties', params: { tab: 'saved' } }) },
        { label: 'Liked Properties', icon: 'heart-outline', onPress: () => router.push({ pathname: '/savedProperties', params: { tab: 'liked' } }) },
    ];

    const version = Constants.expoConfig?.version;

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <ScrollView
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
            >
                <View style={styles.headingRow}>
                    <TabBackButton />
                    <Text style={styles.heading} accessibilityRole="header">Profile</Text>
                </View>

                {/* A failed refresh keeps the old details, but says so */}
                {error && (
                    <MessageState
                        icon="cloud-offline-outline"
                        title={user ? 'Could not refresh profile' : 'Could not load profile'}
                        actionLabel="Retry"
                        onAction={load}
                    />
                )}

                {!user && !error && <ProfileSkeleton />}

                {user && (
                    <>
                        <UserCard user={user} onEdit={() => router.push('/editProfile')} />
                        <InfoCard user={user} />
                        <MenuSection title="Properties" items={properties} />
                        {!!user.isAdmin && (
                            <MenuSection
                                title="Admin"
                                items={[{
                                    label: 'Manage All Properties',
                                    icon: 'shield-checkmark-outline',
                                    onPress: () => router.push('/adminProperties'),
                                }]}
                            />
                        )}
                    </>
                )}

                <View style={styles.footer}>
                    <MenuSection danger items={[{ label: 'Log Out', icon: 'log-out-outline', onPress: confirmLogout }]} />
                    {!!version && <Text style={styles.version}>Version {version}</Text>}
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.xl },
    headingRow: { flexDirection: 'row', alignItems: 'center' },
    heading: { fontSize: 24, fontWeight: '700', color: colors.text },
    footer: { gap: spacing.md },
    version: { fontSize: 12, color: '#777777', textAlign: 'center' },
});

export default ProfileScreen;

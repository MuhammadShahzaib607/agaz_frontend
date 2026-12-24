import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';

import PhotoGallery, { PHOTO_HEIGHT } from '../../components/details/PhotoGallery';
import {
    Amenities, Description, DIVIDER, ListedBy, Location, Overview, present, SECONDARY, Skeleton, Summary, TEXT,
} from '../../components/details/Sections';
import { getAuthConfig } from '../../components/home/api';
import { addRecent, removeRecent } from '../../components/home/recentlyViewed';
import { MessageState } from '../../components/home/Sections';
import { colors, spacing } from '../../components/home/theme';
import { loadSaved, toggleSaved, useIsSaved } from '../../components/home/useSavedProperties';
import { useLike, useLikeSummary } from '../../components/likes/likesStore';
import { logOut } from '../../components/sync/toggleSync';
import { BASE_URL } from '../utils/constants';

const LIKED_COLOR = '#E5484D';
const BAR_HEIGHT = 58; // the floating buttons and the space around them

// In-app chat will be added here
const handleMessageOwner = (property) => {};

const RoundButton = ({ icon, color = TEXT, label, onPress }) => (
    <Pressable
        style={({ pressed }) => [styles.round, pressed && styles.pressed]}
        onPress={onPress}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={label}
    >
        <Ionicons name={icon} size={22} color={color} />
    </Pressable>
);

// Like and save subscribe by themselves, so a tap re-renders only its button
const LikeButton = memo(function LikeButton({ property }) {
    const { liked, toggle } = useLike(property._id);
    const [scale] = useState(() => new Animated.Value(1));

    const press = () => {
        toggle(property); // first, so nothing delays the change
        scale.setValue(1);
        Animated.sequence([
            Animated.timing(scale, { toValue: 1.15, duration: 100, useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
        ]).start();
    };

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <RoundButton
                icon={liked ? 'heart' : 'heart-outline'}
                color={liked ? LIKED_COLOR : TEXT}
                label={liked ? 'Unlike property' : 'Like property'}
                onPress={press}
            />
        </Animated.View>
    );
});

const SaveButton = memo(function SaveButton({ property }) {
    const isSaved = useIsSaved(property._id);

    return (
        <RoundButton
            icon={isSaved ? 'bookmark' : 'bookmark-outline'}
            color={isSaved ? colors.primary : TEXT}
            label={isSaved ? 'Remove from saved' : 'Save property'}
            onPress={() => toggleSaved(property._id, property)}
        />
    );
});

const BottomBar = ({ property, bottom }) => {
    const sold = property.status === 'Sold';
    const phone = present(property.phone);
    const callOff = sold || !phone;

    const call = () => Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Could not start the call', phone));

    return (
        <View style={[styles.bar, { paddingBottom: bottom + spacing.md }]}>
            {sold && <Text style={styles.sold} maxFontSizeMultiplier={1.4}>This property is sold</Text>}
            <View style={styles.buttons}>
                <Pressable
                    style={({ pressed }) => [styles.button, styles.message, sold && styles.off, pressed && styles.pressed]}
                    onPress={() => handleMessageOwner(property)}
                    disabled={sold}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: sold }}
                >
                    <Ionicons name="chatbubble-outline" size={19} color={colors.primary} />
                    <Text style={[styles.buttonText, styles.messageText]} maxFontSizeMultiplier={1.3}>Message</Text>
                </Pressable>
                <Pressable
                    style={({ pressed }) => [styles.button, styles.call, callOff && styles.off, pressed && styles.pressed]}
                    onPress={call}
                    disabled={callOff}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: callOff }}
                >
                    <Ionicons name="call-outline" size={19} color="#FFFFFF" />
                    <Text style={[styles.buttonText, styles.callText]} maxFontSizeMultiplier={1.3}>Call</Text>
                </Pressable>
            </View>
        </View>
    );
};

const PropertyDetails = () => {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [result, setResult] = useState({ id: null, property: null, error: null });
    const [scrolled, setScrolled] = useState(false); // past the photo
    const viewed = useRef(null); // id whose view has been counted

    const current = result.id === id;
    const property = current ? result.property : null;
    const failure = current ? result.error : null;

    const summaryList = useMemo(() => (property ? [property] : []), [property]);
    useLikeSummary(summaryList);

    useEffect(() => { loadSaved(); }, []);

    const load = useCallback(async () => {
        setResult({ id, property: null, error: null });
        let config;
        try {
            config = await getAuthConfig();
            if (!config) return logOut();
            const response = await axios.get(`${BASE_URL}/property/${id}`, config);
            if (!response.data?.data) throw new Error('Unexpected response');
            setResult({ id, property: response.data.data, error: null });
            addRecent(response.data.data);
        } catch (error) {
            if (error.response?.status === 401) return logOut();
            console.warn('Property details failed:', error.response?.status ?? error.message);
            if (error.response?.status === 404) removeRecent([id]);
            setResult({ id, property: null, error: error.response?.status === 404 ? 'missing' : 'failed' });
            return;
        }

        // Counted once per opening, and a failure here never hides the property
        if (viewed.current === id) return;
        viewed.current = id;
        try {
            await axios.post(`${BASE_URL}/property/track-view`, { propertyId: id }, config);
        } catch (error) {
            console.warn('View tracking failed:', error.response?.status ?? error.message);
        }
    }, [id]);

    useEffect(() => { load(); }, [load]);

    const images = property?.images?.filter(Boolean) ?? [];
    const solid = scrolled || !!failure || (!!property && images.length === 0);
    const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

    return (
        <View style={styles.screen}>
            {/* White icons over a photo, dark ones over white */}
            <StatusBar style={solid || !property ? 'dark' : 'light'} />

            {failure ? (
                <View style={[styles.state, { paddingTop: insets.top + BAR_HEIGHT }]}>
                    <MessageState
                        icon={failure === 'missing' ? 'home-outline' : 'cloud-offline-outline'}
                        title={failure === 'missing' ? 'Property not found' : 'Could not load this property'}
                        message={failure === 'missing' ? 'It may have been removed.' : 'Check your connection and try again.'}
                        actionLabel={failure === 'missing' ? undefined : 'Retry'}
                        onAction={load}
                    />
                </View>
            ) : !property ? (
                <Skeleton />
            ) : (
                <>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        scrollEventThrottle={16}
                        onScroll={(event) => {
                            const past = event.nativeEvent.contentOffset.y > PHOTO_HEIGHT - insets.top - BAR_HEIGHT;
                            if (past !== scrolled) setScrolled(past);
                        }}
                    >
                        <PhotoGallery images={images} />
                        <Summary property={property} />
                        <Overview property={property} />
                        <Description text={property.desc} />
                        <Amenities property={property} />
                        <Location property={property} />
                        <ListedBy owner={property.createdBy} />
                    </ScrollView>
                    <BottomBar property={property} bottom={insets.bottom} />
                </>
            )}

            <View style={[styles.top, { paddingTop: insets.top + spacing.sm }, solid && property && styles.topSolid]} pointerEvents="box-none">
                <RoundButton icon="arrow-back" label="Go back" onPress={goBack} />
                {!!property && (
                    <View style={styles.actions}>
                        <LikeButton property={property} />
                        <SaveButton property={property} />
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#FFFFFF' },
    state: { paddingHorizontal: spacing.lg },
    top: {
        position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: 'transparent',
    },
    topSolid: { backgroundColor: '#FFFFFF', borderBottomColor: DIVIDER },
    actions: { flexDirection: 'row', gap: spacing.md },
    round: {
        width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: DIVIDER,
        alignItems: 'center', justifyContent: 'center',
    },
    pressed: { opacity: 0.75 },
    bar: {
        paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm,
        backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: DIVIDER,
    },
    sold: { textAlign: 'center', fontSize: 13, color: SECONDARY },
    buttons: { flexDirection: 'row', gap: spacing.md },
    button: {
        flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    },
    message: { backgroundColor: '#FFFFFF' },
    call: { backgroundColor: colors.primary },
    off: { opacity: 0.4 },
    buttonText: { fontSize: 16, fontWeight: '700' },
    messageText: { color: colors.primary },
    callText: { color: '#FFFFFF' },
});

export default PropertyDetails;

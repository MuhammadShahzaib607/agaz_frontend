import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from './theme';

const ICONS = {
    index: 'home',
    allProperties: 'compass',
    userProperties: 'business',
    profile: 'person',
};

// How far the Post button rises above the white bar. The strip is part of the
// tab bar's own layout, so the button never sits on top of screen content.
const RAISE = 20;
const POST_SIZE = 52;

const useKeyboardVisible = () => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const ios = Platform.OS === 'ios';
        const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
        const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    return visible;
};

const TabBar = ({ state, descriptors, navigation }) => {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const keyboardVisible = useKeyboardVisible();

    if (keyboardVisible) return null;

    const renderTab = (route, index) => {
        const focused = state.index === index;
        const label = descriptors[route.key].options.title ?? route.name;
        const tint = focused ? colors.primary : colors.inactive;
        const icon = ICONS[route.name];

        const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };

        return (
            <Pressable
                key={route.key}
                style={styles.item}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
            >
                <Ionicons name={focused ? icon : `${icon}-outline`} size={24} color={tint} />
                <Text style={[styles.label, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {label}
                </Text>
            </Pressable>
        );
    };

    const tabs = state.routes.map(renderTab);

    return (
        <View style={styles.root}>
            <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
                {tabs.slice(0, 2)}
                <View style={[styles.item, styles.postSlot]}>
                    <Text style={[styles.label, { color: colors.inactive }]} maxFontSizeMultiplier={1.2}>Post</Text>
                </View>
                {tabs.slice(2)}
            </View>

            <View style={styles.postWrapper} pointerEvents="box-none">
                <Pressable
                    style={({ pressed }) => [styles.postButton, pressed && styles.pressed]}
                    onPress={() => router.push('/listProperty')}
                    accessibilityRole="button"
                    accessibilityLabel="Post a property"
                >
                    <Ionicons name="add" size={30} color="#FFFFFF" />
                </Pressable>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { paddingTop: RAISE, backgroundColor: colors.background },
    bar: {
        flexDirection: 'row',
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        boxShadow: '0px -2px 12px rgba(0, 0, 0, 0.06)',
    },
    item: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
    postSlot: { justifyContent: 'flex-end', paddingBottom: 8 },
    label: { fontSize: 11, fontWeight: '600' },
    postWrapper: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
    postButton: {
        width: POST_SIZE,
        height: POST_SIZE,
        borderRadius: POST_SIZE / 2,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0px 4px 10px rgba(27, 94, 32, 0.3)',
    },
    pressed: { opacity: 0.85 },
});

export default TabBar;

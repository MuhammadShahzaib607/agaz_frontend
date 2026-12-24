import React, { useCallback } from 'react';
import { BackHandler, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SHOW_TABS } from '../constants/features';
import { colors } from './home/theme';

// Stands in for the tab bar while it is hidden. Renders nothing when tabs are shown.
const TabBackButton = () => {
    const router = useRouter();

    const goBack = useCallback(() => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
    }, [router]);

    // Android back does the same as the arrow
    useFocusEffect(useCallback(() => {
        if (SHOW_TABS) return undefined;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            goBack();
            return true;
        });
        return () => subscription.remove();
    }, [goBack]));

    if (SHOW_TABS) return null;

    return (
        <Pressable style={styles.button} onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    // Negative margin lines the arrow up with the screen padding
    button: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
});

export default TabBackButton;

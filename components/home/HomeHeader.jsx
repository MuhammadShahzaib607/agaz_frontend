import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from './theme';

const HomeHeader = ({ user, onPressAvatar }) => {
    const [failedUri, setFailedUri] = useState(null);
    const name = user?.firstName || user?.username;
    const uri = user?.profilePic;

    return (
        <View style={styles.header}>
            <Image source={require('../../assets/images/logo.webp')} style={styles.logo} resizeMode="contain" />

            <Pressable
                style={styles.avatar}
                onPress={onPressAvatar}
                accessibilityRole="button"
                accessibilityLabel="Open profile"
            >
                {uri && failedUri !== uri ? (
                    <Image source={{ uri }} style={styles.avatarImage} onError={() => setFailedUri(uri)} />
                ) : name ? (
                    <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
                ) : (
                    <Ionicons name="person-outline" size={22} color={colors.primary} />
                )}
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
    logo: { width: 170, height: 40 }, // same ratio as the 476x112 file
    avatar: {
        width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryLight,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    },
    avatarImage: { width: '100%', height: '100%' },
    initial: { fontSize: 20, fontWeight: '700', color: colors.primary },
});

export default HomeHeader;

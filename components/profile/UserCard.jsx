import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../home/theme';
import { card } from './styles';

const Avatar = ({ uri, name }) => {
    const [failedUri, setFailedUri] = useState(null);

    return (
        <View style={styles.ring}>
            {uri && failedUri !== uri ? (
                <Image source={{ uri }} style={styles.image} onError={() => setFailedUri(uri)} />
            ) : (
                <Text style={styles.initial} allowFontScaling={false}>
                    {name.charAt(0).toUpperCase()}
                </Text>
            )}
        </View>
    );
};

const UserCard = ({ user, onEdit }) => {
    const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.username || '';

    return (
        <View style={styles.card}>
            <View style={styles.top}>
                <Avatar uri={user.profilePic} name={name} />
                <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={2}>{name}</Text>
                    {!!user.email && <Text style={styles.email} numberOfLines={1}>{user.email}</Text>}
                    <View style={styles.pills}>
                        <View style={styles.pill}>
                            <Text style={styles.pillText}>{user.role || 'Member'}</Text>
                        </View>
                        {user.isAdmin === true && (
                            <View style={[styles.pill, styles.adminPill]}>
                                <Text style={[styles.pillText, styles.adminText]}>Admin</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>

            <Pressable
                style={({ pressed }) => [styles.button, pressed && styles.pressed]}
                onPress={onEdit}
                accessibilityRole="button"
            >
                <Text style={styles.buttonText}>Edit Profile</Text>
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    card: { ...card, borderRadius: 20, padding: 20, gap: spacing.lg },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
    ring: {
        width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: colors.primaryLight,
        backgroundColor: colors.primaryLight, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    },
    image: { width: '100%', height: '100%', borderRadius: 33 },
    initial: { fontSize: 28, fontWeight: '700', color: colors.primary },
    info: { flex: 1, gap: spacing.xs },
    name: { fontSize: 19, fontWeight: '700', color: colors.text },
    email: { fontSize: 13, color: '#777777' },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    pill: { paddingHorizontal: spacing.md, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.primaryLight },
    pillText: { fontSize: 12, fontWeight: '600', color: colors.primary },
    adminPill: { backgroundColor: colors.primary },
    adminText: { color: '#FFFFFF' },
    button: {
        minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.primary,
        alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm,
    },
    pressed: { backgroundColor: colors.primaryLight },
    buttonText: { fontSize: 14, fontWeight: '700', color: colors.primary },
});

export default UserCard;

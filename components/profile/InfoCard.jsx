import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import { colors, spacing } from '../home/theme';
import { card } from './styles';

const BIO_LINES = 3;

const Bio = ({ text }) => {
    const [long, setLong] = useState(false);
    const [expanded, setExpanded] = useState(false);

    return (
        <View style={styles.bio}>
            <View>
                <Text style={styles.bioText} numberOfLines={expanded ? undefined : BIO_LINES}>{text}</Text>
                {/* Invisible full-length copy: counts the real lines, which a clamped Text cannot */}
                <Text
                    style={[styles.bioText, styles.measure]}
                    onTextLayout={(event) => setLong(event.nativeEvent.lines.length > BIO_LINES)}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    pointerEvents="none"
                >
                    {text}
                </Text>
            </View>
            {long && (
                <Pressable style={styles.more} onPress={() => setExpanded(!expanded)} accessibilityRole="button">
                    <Text style={styles.moreText}>{expanded ? 'Show less' : 'Read more'}</Text>
                </Pressable>
            )}
        </View>
    );
};

const Row = ({ icon, label, value, first }) => (
    <View accessible>
        {!first && <View style={styles.divider} />}
        <View style={styles.row}>
            <Ionicons name={icon} size={20} color={colors.textSecondary} />
            <View style={styles.rowText}>
                <Text style={styles.label}>{label}</Text>
                <Text style={[styles.value, !value && styles.empty]}>{value || 'Not added'}</Text>
            </View>
        </View>
    </View>
);

const InfoCard = ({ user }) => {
    const bio = user.description?.trim();
    const location = [user.city, user.country].filter(Boolean).join(', ');
    const since = user.createdAt ? moment(user.createdAt).format('MMM YYYY') : '';

    return (
        <View style={styles.card}>
            {!!bio && <Bio key={bio} text={bio} />}
            <Row icon="call-outline" label="Phone" value={user.phone} first={!bio} />
            <Row icon="location-outline" label="Location" value={location} />
            <Row icon="calendar-outline" label="Member since" value={since} />
        </View>
    );
};

const styles = StyleSheet.create({
    card: { ...card, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
    bio: { paddingTop: spacing.md, paddingBottom: spacing.sm },
    bioText: { fontSize: 14, lineHeight: 20, color: colors.text },
    measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
    more: { alignSelf: 'flex-start', minHeight: 44, minWidth: 44, justifyContent: 'center' },
    moreText: { fontSize: 13, fontWeight: '700', color: colors.primary },
    divider: { height: 1, backgroundColor: '#F0F2F0' },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
    rowText: { flex: 1, gap: 2 },
    label: { fontSize: 12, color: '#777777' },
    value: { fontSize: 15, color: colors.text },
    empty: { color: '#A0A8A2' },
});

export default InfoCard;

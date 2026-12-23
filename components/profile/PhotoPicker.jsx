import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../home/theme';

const PhotoPicker = ({ uri, name, uploading, disabled, onPress }) => {
    const [failedUri, setFailedUri] = useState(null);

    return (
        <View style={styles.wrapper}>
            <View style={styles.avatar}>
                {uri && failedUri !== uri ? (
                    <Image source={{ uri }} style={styles.image} onError={() => setFailedUri(uri)} />
                ) : name ? (
                    <Text style={styles.initial} allowFontScaling={false}>{name.charAt(0).toUpperCase()}</Text>
                ) : (
                    <Ionicons name="person-outline" size={40} color={colors.primary} />
                )}
                {uploading && (
                    <View style={styles.uploading} accessibilityLabel="Uploading photo">
                        <ActivityIndicator color="#FFFFFF" />
                    </View>
                )}
            </View>
            <Pressable
                style={styles.cameraTouch}
                onPress={onPress}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel="Change photo"
            >
                <View style={styles.camera}>
                    <Ionicons name="camera-outline" size={18} color="#FFFFFF" />
                </View>
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: { alignSelf: 'center', width: 104, height: 104 },
    avatar: {
        width: 104, height: 104, borderRadius: 52, overflow: 'hidden', backgroundColor: colors.primaryLight,
        alignItems: 'center', justifyContent: 'center',
    },
    image: { width: '100%', height: '100%' },
    initial: { fontSize: 40, fontWeight: '700', color: colors.primary },
    uploading: {
        position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
        alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    // 44 high and wide for touch; the visible button is 34
    cameraTouch: { position: 'absolute', right: -4, bottom: -4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    camera: {
        width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary,
        borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center',
    },
});

export default PhotoPicker;

import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// Fills its parent. Shows a neutral placeholder if the image is missing or fails.
const CoverImage = ({ uri }) => {
    const [failedUri, setFailedUri] = useState(null);

    if (!uri || failedUri === uri) {
        return (
            <View style={styles.placeholder}>
                <Ionicons name="image-outline" size={40} color={colors.inactive} />
            </View>
        );
    }
    return <Image source={{ uri }} style={styles.image} resizeMode="cover" onError={() => setFailedUri(uri)} />;
};

const styles = StyleSheet.create({
    image: { width: '100%', height: '100%' },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

export default CoverImage;

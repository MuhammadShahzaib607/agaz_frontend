import React, { useRef, useState } from 'react';
import { FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CoverImage from '../home/CoverImage';
import { colors, spacing } from '../home/theme';

export const PHOTO_HEIGHT = 380;
const THUMB = 60;
const THUMB_GAP = spacing.sm;

// A swipeable row of full-width pages that reports which one is showing
const Pager = ({ images, width, height, listRef, start = 0, onIndex, renderPhoto }) => (
    <FlatList
        ref={listRef}
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(uri, index) => `${index}-${uri}`}
        initialScrollIndex={start}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        scrollEventThrottle={16}
        onScroll={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / width);
            if (index >= 0 && index < images.length) onIndex(index);
        }}
        renderItem={({ item, index }) => <View style={{ width, height }}>{renderPhoto(item, index)}</View>}
    />
);

// The black full-screen viewer
const Viewer = ({ images, start, onClose }) => {
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const [index, setIndex] = useState(start);

    return (
        <Modal visible animationType="fade" onRequestClose={() => onClose(index)} statusBarTranslucent navigationBarTranslucent>
            <View style={styles.viewer}>
                <Pager
                    images={images}
                    width={width}
                    height={height}
                    start={start}
                    onIndex={setIndex}
                    renderPhoto={(uri) => <Image source={{ uri }} style={styles.fill} resizeMode="contain" />}
                />
                <View style={[styles.viewerBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
                    <Pressable style={styles.close} onPress={() => onClose(index)} accessibilityRole="button" accessibilityLabel="Close photos">
                        <Ionicons name="close" size={24} color="#FFFFFF" />
                    </Pressable>
                    <Text style={styles.viewerCount} maxFontSizeMultiplier={1.3}>{index + 1} / {images.length}</Text>
                    <View style={styles.close} />
                </View>
            </View>
        </Modal>
    );
};

const PhotoGallery = ({ images }) => {
    const { width } = useWindowDimensions();
    const [index, setIndex] = useState(0);
    const [viewing, setViewing] = useState(null); // photo the viewer opened on
    const pager = useRef(null);
    const thumbs = useRef(null);
    const many = images.length > 1;

    const centreThumb = (next) => {
        thumbs.current?.scrollTo({ x: Math.max(0, next * (THUMB + THUMB_GAP) - width / 2 + THUMB), animated: true });
    };

    const changed = (next) => {
        if (next === index) return;
        setIndex(next);
        centreThumb(next);
    };

    const jumpTo = (next) => {
        setIndex(next);
        pager.current?.scrollToOffset({ offset: next * width, animated: false });
    };

    if (images.length === 0) {
        return <View style={styles.photo}><CoverImage /></View>;
    }

    return (
        <View>
            <View style={styles.photo}>
                <Pager
                    listRef={pager}
                    images={images}
                    width={width}
                    height={PHOTO_HEIGHT}
                    onIndex={changed}
                    renderPhoto={(uri, position) => (
                        <Pressable
                            style={styles.fill}
                            onPress={() => setViewing(position)}
                            accessibilityRole="imagebutton"
                            accessibilityLabel={`Photo ${position + 1} of ${images.length}, open full screen`}
                        >
                            <CoverImage uri={uri} />
                        </Pressable>
                    )}
                />
                {many && (
                    <View style={styles.counter} pointerEvents="none">
                        <Ionicons name="images-outline" size={14} color="#FFFFFF" />
                        <Text style={styles.counterText} maxFontSizeMultiplier={1.3}>{index + 1} / {images.length}</Text>
                    </View>
                )}
            </View>

            {many && (
                <ScrollView ref={thumbs} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
                    {images.map((uri, position) => (
                        <Pressable
                            key={`${position}-${uri}`}
                            style={[styles.thumb, position === index && styles.thumbActive]}
                            onPress={() => jumpTo(position)}
                            accessibilityRole="button"
                            accessibilityLabel={`Show photo ${position + 1}`}
                            accessibilityState={{ selected: position === index }}
                        >
                            <CoverImage uri={uri} />
                        </Pressable>
                    ))}
                </ScrollView>
            )}

            {viewing !== null && (
                <Viewer
                    images={images}
                    start={viewing}
                    onClose={(last) => { setViewing(null); jumpTo(last); }}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    photo: { height: PHOTO_HEIGHT, backgroundColor: colors.placeholder },
    fill: { width: '100%', height: '100%' },
    counter: {
        position: 'absolute', right: spacing.lg, bottom: spacing.md, flexDirection: 'row', alignItems: 'center',
        gap: 6, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    counterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
    thumbRow: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: THUMB_GAP },
    thumb: {
        width: THUMB, height: THUMB, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent',
        backgroundColor: colors.placeholder,
    },
    thumbActive: { borderColor: colors.primary },
    viewer: { flex: 1, backgroundColor: '#000000' },
    viewerBar: {
        position: 'absolute', left: spacing.sm, right: spacing.sm,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    viewerCount: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});

export default PhotoGallery;

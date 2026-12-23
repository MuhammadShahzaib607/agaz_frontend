import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
    StyleSheet, Text, View, FlatList, Image, 
    TouchableOpacity, ActivityIndicator, SafeAreaView, 
    StatusBar, Platform, Dimensions, LayoutAnimation 
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../utils/constants';

const { width, height } = Dimensions.get('window');
const PRIMARY_GREEN = '#1B5E20';
const BG_COLOR = '#F4F7F4'; // Slightly softer background

const savedProperties = () => {
    const router = useRouter();
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchSavedProperties = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await axios.get(`${BASE_URL}/property/my-favorites`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data.success) {
                setProperties(response.data.data);
            }
        } catch (error) {
            console.error("Fetch Error:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchSavedProperties();
    }, []);

    const handleUnsave = async (id) => {
        // UI Animation: Smoothly remove item
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        
        // 1. Instant UI update (Optimistic)
        setProperties(prev => prev.filter(p => p._id !== id));

        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await axios.put(`${BASE_URL}/property/unsave`, 
                { propertyId: id },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (!response.data.success) {
                fetchSavedProperties(); // Rollback if failed
            }
        } catch (error) {
            fetchSavedProperties(); // Rollback on error
            alert("Connection error while unsaving.");
        }
    };

    const renderEmptyState = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons name="home-heart" size={70} color="#A5D6A7" />
            </View>
            <Text style={styles.emptyTitle}>No Such Property Found</Text>
            <Text style={styles.emptySubtitle}>
                Tap the heart on any property to save it here for later.
            </Text>
            <TouchableOpacity 
                style={styles.exploreBtn} 
                onPress={() => router.dismissTo('/allProperties')}
            >
                <Text style={styles.exploreBtnText}>Find Properties</Text>
                <Ionicons name="search" size={18} color="#FFF" style={{marginLeft: 8}} />
            </TouchableOpacity>
        </View>
    );

    const renderItem = ({ item }) => (
        <TouchableOpacity 
            activeOpacity={0.9}
            style={styles.card}
            onPress={() => router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
        >
            <View style={styles.imageWrapper}>
                <Image source={{ uri: item.images[0] }} style={styles.image} />
                <View style={styles.propertyBadge}>
                    <Text style={styles.badgeText}>Verified</Text>
                </View>
            </View>

            <View style={styles.cardContent}>
                <View style={styles.priceHeader}>
                    <Text style={styles.priceText}>Rs. {item.price.toLocaleString()}</Text>
                    <TouchableOpacity 
                        style={styles.trashBtn} 
                        onPress={() => handleUnsave(item._id)}
                    >
                        <Feather name="trash-2" size={18} color="#FF5252" />
                    </TouchableOpacity>
                </View>

                <Text style={styles.titleText}>{item.title.slice(0, 10)}....</Text>
                
                <View style={styles.locationRow}>
                    <Ionicons name="location-sharp" size={14} color={PRIMARY_GREEN} />
                    <Text style={styles.locationText} numberOfLines={1}>
                        {item.city} • {item.areaSize} Marla
                    </Text>
                </View>

                <View style={styles.cardFooter}>
                    <View style={styles.detailsTag}>
                        <Text style={styles.detailsTagText}>View Details</Text>
                    </View>
                    <Ionicons name="arrow-forward-circle" size={28} color={PRIMARY_GREEN} />
                </View>
            </View>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={PRIMARY_GREEN} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={26} color={PRIMARY_GREEN} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Saved Properties</Text>
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{properties.length}</Text>
                </View>
            </View>

            <FlatList
                data={properties}
                extraData={properties} // CRITICAL: This forces re-render on state change
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={renderEmptyState}
                onRefresh={fetchSavedProperties}
                refreshing={refreshing}
                showsVerticalScrollIndicator={false}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: BG_COLOR },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 10,
        paddingBottom: 20,
        backgroundColor: BG_COLOR,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF',
        justifyContent: 'center', alignItems: 'center', elevation: 3,
        shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5,
    },
    headerTitle: { 
        flex: 1, fontSize: 22, fontWeight: '900', color: PRIMARY_GREEN, 
        marginLeft: 15, letterSpacing: -0.5 
    },
    countBadge: {
        backgroundColor: PRIMARY_GREEN,
        paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20,
    },
    countText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
    
    listContent: { paddingHorizontal: 20, paddingBottom: 50 },
    
    card: {
        backgroundColor: '#FFF',
        borderRadius: 24,
        flexDirection: 'row',
        marginBottom: 18,
        padding: 10,
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        paddingRight: 20
    },
    imageWrapper: { position: 'relative' },
    image: { width: 120, height: 130, borderRadius: 20, backgroundColor: '#F0F0F0' },
    propertyBadge: {
        position: 'absolute', top: 8, left: 8,
        backgroundColor: 'rgba(27, 94, 32, 0.9)',
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    },
    badgeText: { color: '#FFF', fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase' },

    cardContent: { flex: 1, marginLeft: 15, height: 130, justifyContent: 'space-between', paddingVertical: 5 },
    priceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    priceText: { fontSize: 15, fontWeight: '900', color: PRIMARY_GREEN },
    trashBtn: { padding: 5 },
    
    titleText: { fontSize: 16, fontWeight: '700', color: '#333', marginTop: -5 },
    locationRow: { flexDirection: 'row', alignItems: 'center' },
    locationText: { fontSize: 13, color: '#666', marginLeft: 4, flex: 1 },
    
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    detailsTag: {
        backgroundColor: '#F1F8E9', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8,
    },
    detailsTagText: { fontSize: 11, fontWeight: '800', color: PRIMARY_GREEN, textTransform: 'uppercase' },

    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: height * 0.15 },
    emptyIconCircle: {
        width: 140, height: 140, borderRadius: 70, backgroundColor: '#E8F5E9',
        justifyContent: 'center', alignItems: 'center', marginBottom: 25,
    },
    emptyTitle: { fontSize: 24, fontWeight: '900', color: '#1B5E20' },
    emptySubtitle: { 
        fontSize: 15, color: '#666', textAlign: 'center', 
        paddingHorizontal: 40, marginTop: 10, lineHeight: 22 
    },
    exploreBtn: {
        flexDirection: 'row', marginTop: 30, backgroundColor: PRIMARY_GREEN, 
        paddingVertical: 16, paddingHorizontal: 35, borderRadius: 18,
        elevation: 8, shadowColor: PRIMARY_GREEN, shadowOpacity: 0.3, shadowRadius: 10,
    },
    exploreBtnText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
});

export default savedProperties;
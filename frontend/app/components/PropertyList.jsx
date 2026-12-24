import React, { useEffect, useState, useCallback } from 'react';
import { 
    StyleSheet, Text, View, FlatList, Image, 
    TouchableOpacity, Dimensions, ActivityIndicator 
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const PRIMARY_GREEN = '#1B5E20';

const PropertyList = ({ data, refreshTrigger, setRefreshTrigger }) => {
    const [savedPropIds, setSavedPropIds] = useState(new Set());
    const [actionLoadingId, setActionLoadingId] = useState(null); // Specific item loading

    // 1. Fetch only saved property IDs for faster comparison
    const fetchSavedProperties = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            if (!token) return;

            const response = await axios.get(`${BASE_URL}/property/my-favorites`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data.success) {
                // Hum sirf IDs ka Set bana rahay hain taake search fast ho
                const ids = response.data.data.map(p => p._id);
                setSavedPropIds(new Set(ids));
            }
        } catch (error) {
            console.error("Fetch Saved Error:", error);
        }
    };

    useEffect(() => {
        fetchSavedProperties();
    }, [refreshTrigger]);

    // 2. Optimized Toggle Handler
    const toggleSaveHandler = async (id) => {
        const isCurrentlySaved = savedPropIds.has(id);
        
        // --- OPTIMISTIC UPDATE (Foran UI badal do) ---
        const newSavedIds = new Set(savedPropIds);
        if (isCurrentlySaved) newSavedIds.delete(id);
        else newSavedIds.add(id);
        setSavedPropIds(newSavedIds);
        
        setActionLoadingId(id); // Sirf is icon par loading dikhao (optional)

        try {
            const token = await AsyncStorage.getItem('userToken');
            const endpoint = isCurrentlySaved ? 'unsave' : 'save';
            
            await axios.put(`${BASE_URL}/property/${endpoint}`, 
                { propertyId: id },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            // Parent ko batao ke data refresh kare (background mein)
            setRefreshTrigger(prev => !prev);
        } catch (error) {
            // Error ki surat mein wapas purani state par le jao
            console.error("Toggle Error:", error);
            const rollbackIds = new Set(savedPropIds);
            setSavedPropIds(rollbackIds);
            alert("Connection error. Please try again.");
        } finally {
            setActionLoadingId(null);
        }
    };

    const renderPropertyCard = ({ item }) => {
        const router = useRouter();
        const isSaved = savedPropIds.has(item._id);
        const description = item.description || "Beautiful property...";
        const shortDesc = description.length > 100 ? description.substring(0, 100) + "..." : description;

        return (
            <TouchableOpacity activeOpacity={0.9} style={styles.card}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: item.images[0] }} style={styles.image} resizeMode="cover" />
                    <View style={styles.priceTag}>
                        <Text style={styles.priceText}>Rs. {item.price.toLocaleString()}</Text>
                    </View>

                    {/* --- FIXED WISHLIST BUTTON --- */}
                    <TouchableOpacity 
                        style={styles.wishlistBtn} 
                        onPress={() => toggleSaveHandler(item._id)}
                        disabled={actionLoadingId === item._id}
                    >
                        {actionLoadingId === item._id ? (
                            <ActivityIndicator size="small" color={PRIMARY_GREEN} />
                        ) : (
                            <Ionicons 
                                name={isSaved ? "bookmark" : "bookmark-outline"} 
                                size={24} 
                                color={isSaved ? "red" : PRIMARY_GREEN} 
                            />
                        )}
                    </TouchableOpacity>
                </View>

                {/* Details Section (Same as before) */}
                <View style={styles.content}>
                    <View style={styles.headerRow}>
                        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>Views: {item.totalViews}</Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <Ionicons name="location-sharp" size={16} color={PRIMARY_GREEN} />
                        <Text style={styles.locationText}>{item.city}, Pakistan</Text>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statItem}>
                            <MaterialCommunityIcons name="bed-double-outline" size={18} color="#666" />
                            <Text style={styles.statText}>{item.bedrooms} Beds</Text>
                        </View>
                        <View style={styles.statItem}>
                            <MaterialCommunityIcons name="shower" size={18} color="#666" />
                            <Text style={styles.statText}>{item.bathrooms} Baths</Text>
                        </View>
                        <View style={styles.statItem}>
                            <FontAwesome5 name="ruler-combined" size={14} color="#666" />
                            <Text style={styles.statText}>{item.areaSize} {item.sizePostfix}</Text>
                        </View>
                    </View>

                    <Text style={styles.descText}>{shortDesc}</Text>

                    <View style={styles.footer}>
                        <View style={styles.userInfo}>
                            <View style={styles.avatarPlaceholder}>
                                <Text style={styles.avatarText}>{item.createdBy.username.charAt(0).toUpperCase()}</Text>
                            </View>
                            <Text style={styles.username}>{item.createdBy.username}</Text>
                        </View>
                        <TouchableOpacity 
                            style={styles.detailsBtn} 
                            onPress={()=> router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
                        >
                            <Text style={styles.detailsBtnText}>View Details</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.listContainer}>
            <View style={styles.listHeader}>
                <Text style={styles.totalText}>Found {data?.length || 0} Properties</Text>
            </View>
            <FlatList
                data={data}
                keyExtractor={(item) => item._id}
                renderItem={renderPropertyCard}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                removeClippedSubviews={true} // Performance improvement
            />
        </View>
    );
};

const styles = StyleSheet.create({
    listContainer: { flex: 1, paddingHorizontal: 15 },
    listHeader: { marginVertical: 15, paddingLeft: 5 },
    totalText: { fontSize: 16, fontWeight: '700', color: '#333' },
    card: {
        backgroundColor: '#FFF',
        borderRadius: 25,
        marginBottom: 20,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 15,
        shadowOffset: { width: 0, height: 5 },
    },
    imageContainer: {
        width: '100%',
        height: 220,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    priceTag: {
        position: 'absolute',
        bottom: 15,
        left: 15,
        backgroundColor: PRIMARY_GREEN,
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 12,
    },
    priceText: {
        color: '#FFF',
        fontWeight: '800',
        fontSize: 16,
    },
    wishlistBtn: {
        position: 'absolute',
        top: 15,
        right: 15,
        backgroundColor: 'rgba(255,255,255,0.9)',
        width: 38,
        height: 38,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 15,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1A1A1A',
        flex: 1,
    },
    badge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    badgeText: {
        color: PRIMARY_GREEN,
        fontSize: 12,
        fontWeight: '700',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 5,
    },
    locationText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 4,
        fontWeight: '500',
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 15,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#F0F0F0',
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statText: {
        fontSize: 13,
        color: '#444',
        fontWeight: '600',
    },
    descText: {
        fontSize: 13,
        color: '#777',
        lineHeight: 18,
        marginBottom: 15,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 5,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: PRIMARY_GREEN,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    username: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    detailsBtn: {
        backgroundColor: '#F1F8E9',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 10,
    },
    detailsBtnText: {
        color: PRIMARY_GREEN,
        fontWeight: '700',
        fontSize: 13,
    },
});

export default PropertyList;
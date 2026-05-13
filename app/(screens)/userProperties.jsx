import React, { useState, useEffect, useCallback } from 'react';
import { 
    StyleSheet, Text, View, FlatList, Image, 
    TouchableOpacity, SafeAreaView, StatusBar, ActivityIndicator, 
    Platform, Dimensions, Alert // Added Alert for delete confirmation
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import moment from 'moment';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../utils/constants'; 

const PRIMARY_GREEN = '#1B5E20';
const { width } = Dimensions.get('window');

const UserProperties = () => {
    const router = useRouter();
    
    const [properties, setProperties] = useState([]);
    const [filter, setFilter] = useState('All');
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [totalCount, setTotalCount] = useState(0);

    const fetchUserProperties = async (pageNum, isRefreshing = false) => {
        if (loading || (!hasMore && !isRefreshing)) return;
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.get(`${BASE_URL}/property/userProperties`, {
                params: { page: pageNum, limit: 10 },
                headers: { Authorization: `Bearer ${token}` }
            });

            const newProperties = res.data.data.properties;
            setTotalCount(res.data.data.totalProperties);
            
            if (isRefreshing) {
                setProperties(newProperties);
            } else {
                setProperties(prev => [...prev, ...newProperties]);
            }
            setHasMore(pageNum < res.data.data.totalPages);
        } catch (error) {
            console.error("Error fetching user properties:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // --- Delete Property Logic ---
    const handleDelete = async (propertyId) => {
        Alert.alert(
            "Delete Property",
            "Are you sure you want to delete this listing?",
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Delete", 
                    style: "destructive", 
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem('userToken');
                            await axios.delete(`${BASE_URL}/property/delete-property`, {
                                headers: { Authorization: `Bearer ${token}` },
                                data: { propertyId }
                            });
                            // UI se remove karna
                            setProperties(prev => prev.filter(p => p._id !== propertyId));
                            setTotalCount(prev => prev - 1);
                        } catch (error) {
                            Alert.alert("Error", "Could not delete property. Try again.");
                        }
                    } 
                }
            ]
        );
    };

    useEffect(() => {
        fetchUserProperties(1, true);
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        setPage(1);
        setHasMore(true);
        fetchUserProperties(1, true);
    };

    const handleLoadMore = () => {
        if (hasMore && !loading) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchUserProperties(nextPage);
        }
    };

    const getFilteredData = () => {
        if (filter === 'Verified') return properties.filter(p => p.isVerified);
        if (filter === 'Unverified') return properties.filter(p => !p.isVerified);
        return properties;
    };

    const FilterChip = ({ label }) => (
        <TouchableOpacity 
            style={[styles.chip, filter === label && styles.activeChip]}
            onPress={() => setFilter(label)}
        >
            <Text style={[styles.chipText, filter === label && styles.activeChipText]}>{label}</Text>
        </TouchableOpacity>
    );

    const renderPropertyCard = ({ item }) => {
        const formattedDate = moment(item.createdAt).format('DD-MMMM-YYYY');
        return (
            <View style={styles.card}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: item.images[0] }} style={styles.image} />
                    
                    {/* Action Buttons (Edit & Delete) */}
                    <View style={styles.actionButtonsContainer}>
                        <TouchableOpacity 
                            style={[styles.iconBtn, styles.editBtn]} 
                            onPress={() => router.push({ pathname: "/editProperty", params: { id: item._id } })}
                        >
                            <Ionicons name="pencil" size={18} color="white" />
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={[styles.iconBtn, styles.deleteBtn]} 
                            onPress={() => handleDelete(item._id)}
                        >
                            <Ionicons name="trash-outline" size={18} color="white" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.badgeContainer}>
                        <View style={[styles.statusBadge, item.isVerified ? styles.verifiedBadge : styles.unverifiedBadge]}>
                            <MaterialCommunityIcons 
                                name={item.isVerified ? "check-decagram" : "alert-circle"} 
                                size={14} color="white" 
                            />
                            <Text style={styles.badgeText}>{item.isVerified ? "Verified" : "Unverified"}</Text>
                        </View>
                    </View>
                    <View style={styles.viewCountBadge}>
                        <Ionicons name="eye" size={12} color="white" />
                        <Text style={styles.viewText}>{item.totalViews} Views</Text>
                    </View>
                </View>

                <View style={styles.cardDetails}>
                    <View style={styles.rowBetween}>
                        <Text style={styles.propertyType}>{item.propertyType} • {item.purpose}</Text>
                        <Text style={styles.dateText}>{formattedDate}</Text>
                    </View>
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={14} color="#666" />
                        <Text style={styles.locationText}>{item.address}, {item.city}</Text>
                    </View>
                    <View style={styles.priceRow}>
                        <Text style={styles.price}>Rs. {item.price.toLocaleString()}</Text>
                        <Text style={styles.area}>{item.areaSize} {item.sizePostfix}</Text>
                    </View>
                    <View style={styles.divider} />
                    <TouchableOpacity 
                        style={styles.detailsBtn}
                        onPress={() => router.push({ pathname: "/propertyDetails", params: { id: item._id } })}
                    >
                        <Text style={styles.detailsBtnText}>View Details</Text>
                        <Ionicons name="chevron-forward" size={16} color={PRIMARY_GREEN} />
                    </TouchableOpacity>
                </View>
            </View>
        );  
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.topOverlay} />
            
            <View style={styles.navHeader}>
                <TouchableOpacity style={styles.backBtnStyle} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color="#1B5E20" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Total Properties: {properties?.length}</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.filterContainer}>
                <FilterChip label="All" />
                <FilterChip label="Verified" />
                <FilterChip label="Unverified" />
            </View>

            <FlatList
                data={getFilteredData()}
                keyExtractor={(item, index) => item._id + index}
                renderItem={renderPropertyCard}
                contentContainerStyle={styles.listContent}
                onRefresh={onRefresh}
                refreshing={refreshing}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={() => (
                    loading && !refreshing ? <ActivityIndicator size="small" color={PRIMARY_GREEN} style={{ marginVertical: 20 }} /> : null
                )}
                ListEmptyComponent={!loading && (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="business-outline" size={60} color="#DDD" />
                        <Text style={styles.emptyText}>No properties found.</Text>
                    </View>
                )}
            />
            <View style={styles.bottomBlur} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9F9F9' },
    topOverlay: { height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight + 10 },
    navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
    navTitle: { fontSize: 20, fontWeight: '900', color: '#1B5E20' },
    backBtnStyle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    filterContainer: { flexDirection: 'row', padding: 20, gap: 10 },
    chip: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, backgroundColor: '#EEE' },
    activeChip: { backgroundColor: PRIMARY_GREEN },
    chipText: { color: '#666', fontWeight: '600' },
    activeChipText: { color: '#FFF' },
    listContent: { paddingHorizontal: 20, paddingBottom: 80 }, // Increased for bottom blur
    card: { backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, elevation: 4, overflow: 'hidden' },
    imageContainer: { width: '100%', height: 160 },
    image: { width: '100%', height: '100%' },
    
    // Action Buttons Overlay
    actionButtonsContainer: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 8 },
    iconBtn: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', elevation: 5 },
    editBtn: { backgroundColor: PRIMARY_GREEN },
    deleteBtn: { backgroundColor: '#C62828' },

    badgeContainer: { position: 'absolute', top: 12, left: 12, gap: 5 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
    verifiedBadge: { backgroundColor: '#2E7D32' },
    unverifiedBadge: { backgroundColor: '#C62828' },
    featuredBadge: { backgroundColor: '#F9A825' },
    badgeText: { color: 'white', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
    viewCountBadge: { position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
    viewText: { color: 'white', fontSize: 11, fontWeight: '600' },
    cardDetails: { padding: 15 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    propertyType: { fontSize: 11, fontWeight: '700', color: PRIMARY_GREEN, textTransform: 'uppercase' },
    dateText: { fontSize: 11, color: '#888' },
    title: { fontSize: 17, fontWeight: '700', color: '#222', marginVertical: 4 },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
    locationText: { fontSize: 13, color: '#666' },
    priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    price: { fontSize: 18, fontWeight: '800', color: PRIMARY_GREEN },
    area: { fontSize: 13, fontWeight: '600', color: '#444' },
    divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 12 },
    detailsBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
    detailsBtnText: { color: PRIMARY_GREEN, fontWeight: '700', fontSize: 14 },
    emptyContainer: { alignItems: 'center', marginTop: 80 },
    emptyText: { marginTop: 10, color: '#999', fontSize: 16 },
    bottomBlur: { position: 'absolute', bottom: 0, height: 40, width: width, backgroundColor: 'rgba(249,249,249,0.8)' }
});

export default UserProperties;
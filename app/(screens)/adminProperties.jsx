import React, { useState, useEffect, useMemo } from 'react';
import {
    StyleSheet, Text, View, FlatList, Image, TouchableOpacity,
    SafeAreaView, ActivityIndicator, Alert, StatusBar, Dimensions, Modal,
    Platform
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2; // Grid calculation

// Professional Color Palette
const PRIMARY_GREEN = '#1B5E20';
const ACCENT_BG = '#F1F5F9';
const SUCCESS_COLOR = '#10B981';
const FEATURE_COLOR = '#F59E0B';
const DANGER_COLOR = '#EF4444';
const SOFT_GREEN = '#ECFDF5';

const AdminProperties = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [properties, setProperties] = useState([]);
    const [stats, setStats] = useState({ total: 0 });
    const [refreshData, setRefreshData] = useState(false)
    const [activeFilter, setActiveFilter] = useState('all'); // ['all', 'verified', 'unverified', 'featured']

    useEffect(() => {
        fetchAdminData();
    }, [refreshData]);

    const fetchAdminData = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.get(`${BASE_URL}/property/admin/all`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setProperties(res.data.data.properties);
                setStats({ total: res.data.data.totalProperties });
            }
        } catch (error) {
            Alert.alert("Error", "Could not fetch records.");
        } finally {
            setLoading(false);
        }
    };

    // Filtered Data Logic
    const filteredProperties = useMemo(() => {
        switch (activeFilter) {
            case 'verified': return properties.filter(p => p.isVerified);
            case 'unverified': return properties.filter(p => !p.isVerified);
            case 'featured': return properties.filter(p => p.isFeatured);
            default: return properties;
        }
    }, [properties, activeFilter]);

    // API Logic (Unchanged as requested)
    const handleToggleVerify = async (propertyId, currentStatus) => {
        setActionLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.put(`${BASE_URL}/property/verify-property`, 
                { propertyId, isVerified: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.data.success) {
                setProperties(prev => prev.map(p => p._id === propertyId ? { ...p, isVerified: !currentStatus } : p));
            }
        } catch (error) { Alert.alert("Error", "Verification failed"); }
        finally { setActionLoading(false); }
    };

    const handleToggleFeature = async (propertyId, currentStatus) => {
        setActionLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.put(`${BASE_URL}/property/feature-property`, 
                { propertyId, isFeatured: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.data.success) {
                setProperties(prev => prev.map(p => p._id === propertyId ? { ...p, isFeatured: !currentStatus } : p));
            }
        } catch (error) { Alert.alert("Error", "Feature update failed"); }
        finally { setActionLoading(false); }
    };

    const handleDelete = (propertyId) => {
        Alert.alert("Delete", "Are you sure?", [
            { text: "No" },
            { text: "Delete", style: 'destructive', onPress: async () => {
                setActionLoading(true);
                try {
                    const token = await AsyncStorage.getItem('userToken');
                    await axios.delete(`${BASE_URL}/property/delete-property`, {
                        headers: { Authorization: `Bearer ${token}` },
                        data: { propertyId }
                    });
                    setProperties(prev => prev.filter(p => p._id !== propertyId));
                    setRefreshData(!refreshData)
                } catch (error) { Alert.alert("Error", "Delete failed"); }
                finally { setActionLoading(false); }
            }}
        ]);
    };

    // Component: Filter Button
    const FilterBtn = ({ title, type }) => (
        <TouchableOpacity 
            onPress={() => setActiveFilter(type)}
            style={[styles.filterBtn, activeFilter === type && styles.filterBtnActive]}
        >
            <Text style={[styles.filterBtnText, activeFilter === type && styles.filterBtnTextActive]}>{title}</Text>
        </TouchableOpacity>
    );

    // Component: Grid Card
    const PropertyCard = ({ item }) => (
        <View style={styles.gridCard}>
            <View style={styles.imgWrapper}>
                <Image source={{ uri: item.images[0] }} style={styles.gridImg} />
                <View style={styles.viewBadge}>
                    <Ionicons name="eye" size={10} color="#FFF" />
                    <Text style={styles.viewText}>{item.totalViews}</Text>
                </View>
            </View>

            <View style={styles.gridInfo}>
                <Text style={styles.gridTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.gridPrice}>Rs.{item.price.toLocaleString()}</Text>
            </View>

            <View style={styles.gridActions}>
                <TouchableOpacity 
                    style={styles.detailBtn}
                    onPress={() => router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
                >
                    <Ionicons name="apps-outline" size={16} color={PRIMARY_GREEN} />
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionIcon, item.isVerified && {backgroundColor: SUCCESS_COLOR}]}
                    onPress={() => handleToggleVerify(item._id, item.isVerified)}
                >
                    <MaterialCommunityIcons name="shield-check" size={16} color={item.isVerified ? "#FFF" : "#64748B"} />
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.actionIcon, item.isFeatured && {backgroundColor: FEATURE_COLOR}]}
                    onPress={() => handleToggleFeature(item._id, item.isFeatured)}
                >
                    <Ionicons name="star" size={14} color={item.isFeatured ? "#FFF" : "#64748B"} />
                </TouchableOpacity>

                <TouchableOpacity style={styles.deleteIcon} onPress={() => handleDelete(item._id)}>
                    <Ionicons name="trash" size={14} color={DANGER_COLOR} />
                </TouchableOpacity>
            </View>
        </View>
    );

    if (loading) return <View style={styles.centered}><ActivityIndicator color={PRIMARY_GREEN} /></View>;

    return (
        <>
        <View style={styles.topOverlay} />
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            {/* Action Loader Overlay */}
            <Modal transparent visible={actionLoading}>
                <View style={styles.modalOverlay}><ActivityIndicator size="large" color="#FFF" /></View>
            </Modal>

            {/* Top Navigation */}
            <View style={styles.navbar}>
                <TouchableOpacity style={styles.navCircleBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={20} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>All Properties</Text>
                <View style={styles.navCircleBtn}>
                    <Text style={styles.countText}>{stats.total}</Text>
                </View>
            </View>

            {/* Filter Row */}
            <View style={styles.filterWrapper}>
                <FilterBtn title="All" type="all" />
                <FilterBtn title="Verified" type="verified" />
                <FilterBtn title="Unverified" type="unverified" />
                <FilterBtn title="Featured" type="featured" />
            </View>

            {/* Properties Grid */}
            <FlatList
                data={filteredProperties}
                keyExtractor={item => item._id}
                renderItem={PropertyCard}
                numColumns={2}
                columnWrapperStyle={{ justifyContent: 'space-between' }}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={<Text style={styles.emptyText}>No matching properties found.</Text>}
            />
        </SafeAreaView>
        <View style={styles.bottomBar} />
        </>
    );
};

const styles = StyleSheet.create({
    topOverlay: { height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight, backgroundColor: '#FFF' },
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },

    // Navbar
    navbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#FFF'
    },
    navCircleBtn: {
        width: 38, height: 38, borderRadius: 19, backgroundColor: PRIMARY_GREEN,
        justifyContent: 'center', alignItems: 'center', elevation: 3
    },
    navTitle: { fontSize: 17, fontWeight: '800', color: PRIMARY_GREEN, letterSpacing: 0.5 },
    countText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },

    // Filters
    filterWrapper: {
        flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8
    },
    filterBtn: {
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, 
        backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0'
    },
    filterBtnActive: { backgroundColor: PRIMARY_GREEN, borderColor: PRIMARY_GREEN },
    filterBtnText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
    filterBtnTextActive: { color: '#FFF' },

    // Grid Card
    listContent: { padding: 16, paddingBottom: 35 },
    gridCard: {
        backgroundColor: '#FFF', width: CARD_WIDTH, borderRadius: 20,
        marginBottom: 16, overflow: 'hidden', elevation: 2, borderWeight: 1, borderColor: '#F1F5F9'
    },
    imgWrapper: { position: 'relative' },
    gridImg: { width: '100%', height: 110 },
    viewBadge: {
        position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)',
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, 
        paddingVertical: 2, borderRadius: 8, gap: 3
    },
    viewText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },

    gridInfo: { padding: 10 },
    gridTitle: { fontSize: 13, fontWeight: '700', color: PRIMARY_GREEN },
    gridPrice: { fontSize: 12, fontWeight: '800', color: SUCCESS_COLOR, marginTop: 2 },

    // Action Row in Card
    gridActions: {
        flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F1F5F9',
        padding: 8, justifyContent: 'space-between', alignItems: 'center',
        gap: 7
    },
    detailBtn: { 
        backgroundColor: ACCENT_BG, padding: 6, borderRadius: 8, flex: 1, 
        marginRight: 6, alignItems: 'center'
    },
    actionIcon: { 
        width: 30, height: 30, borderRadius: 8, backgroundColor: ACCENT_BG,
        justifyContent: 'center', alignItems: 'center'
    },
    deleteIcon: { 
        width: 30, height: 30, borderRadius: 8, backgroundColor: '#FEF2F2',
        justifyContent: 'center', alignItems: 'center'
    },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#94A3B8', fontWeight: '600' },
    bottomBar: { 
        position: 'absolute', bottom: 0, width: width, backgroundColor: 'white', 
        height: 30
    },
});

export default AdminProperties;
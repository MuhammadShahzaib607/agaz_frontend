import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, FlatList, Image, TouchableOpacity,
    SafeAreaView, ActivityIndicator, Alert, StatusBar, Dimensions, Modal,
    Platform
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';

const { width, height } = Dimensions.get('window');
const ADMIN_PRIMARY = '#1E293B';
const PRIMARY_GREEN = '#1B5E20';
const SUCCESS_COLOR = '#10B981';
const FEATURE_COLOR = '#F59E0B';
const DANGER_COLOR = '#EF4444';

const AdminProperties = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false); // ✅ Loader for API actions
    const [properties, setProperties] = useState([]);
    const [stats, setStats] = useState({ total: 0, page: 1 });

    useEffect(() => {
        fetchAdminData();
    }, []);

    const fetchAdminData = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.get(`${BASE_URL}/property/admin/all`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setProperties(res.data.data.properties);
                setStats({
                    total: res.data.data.totalProperties,
                    page: res.data.data.currentPage
                });
            }
        } catch (error) {
            Alert.alert("Error", "Could not fetch admin records.");
        } finally {
            setLoading(false);
        }
    };

    // ✅ Alag Function: Verify Toggle
    const handleToggleVerify = async (propertyId, currentStatus) => {
        setActionLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.put(`${BASE_URL}/property/verify-property`, 
                { propertyId, isVerified: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (res.data.success) {
                setProperties(prev => prev.map(p => 
                    p._id === propertyId ? { ...p, isVerified: !currentStatus } : p
                ));
            }
        } catch (error) {
            Alert.alert("Verify Failed", error.response?.data?.message || "Error");
        } finally {
            setActionLoading(false);
        }
    };

    // ✅ Alag Function: Feature Toggle (Fix focus yahan hai)
    const handleToggleFeature = async (propertyId, currentStatus) => {
        setActionLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.put(`${BASE_URL}/property/feature-property`, 
                { propertyId, isFeatured: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (res.data.success) {
                setProperties(prev => prev.map(p => 
                    p._id === propertyId ? { ...p, isFeatured: !currentStatus } : p
                ));
            }
        } catch (error) {
            Alert.alert("Feature Failed", error.response?.data?.message || "Error");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = (propertyId) => {
        Alert.alert("Delete Listing", "Permanently remove this property?", [
            { text: "Cancel", style: "cancel" },
            { 
                text: "Delete Now", 
                style: "destructive", 
                onPress: async () => {
                    setActionLoading(true);
                    try {
                        const token = await AsyncStorage.getItem('userToken');
                        await axios.delete(`${BASE_URL}/property/delete-property`, {
                            headers: { Authorization: `Bearer ${token}` },
                            data: { propertyId }
                        });
                        setProperties(prev => prev.filter(p => p._id !== propertyId));
                        setStats(prev => ({ ...prev, total: prev.total - 1 }));
                    } catch (error) {
                        Alert.alert("Error", "Delete failed");
                    } finally {
                        setActionLoading(false);
                    }
                }
            }
        ]);
    };

    const PropertyCard = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <Image 
                    source={{ uri: item.images[0] || 'https://via.placeholder.com/150' }} 
                    style={styles.propertyImg} 
                />
                <View style={styles.mainDetails}>
                    <View style={styles.badgeRow}>
                        {item.isVerified && (
                            <View style={[styles.badge, { backgroundColor: '#D1FAE5' }]}>
                                <Ionicons name="checkmark-circle" size={12} color={SUCCESS_COLOR} />
                                <Text style={[styles.badgeText, { color: SUCCESS_COLOR }]}>Verified</Text>
                            </View>
                        )}
                        {item.isFeatured && (
                            <View style={[styles.badge, { backgroundColor: '#FEF3C7' }]}>
                                <Ionicons name="star" size={12} color={FEATURE_COLOR} />
                                <Text style={[styles.badgeText, { color: FEATURE_COLOR }]}>Featured</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.price}>Rs. {item.price.toLocaleString()}</Text>
                    <Text style={styles.location} numberOfLines={1}>
                        <Ionicons name="location-outline" size={12} /> {item.city}, {item.address}
                    </Text>
                </View>
            </View>

            <View style={styles.userSection}>
                <View style={styles.userInfo}>
                    <Image 
                        source={{ uri: item.createdBy.profilePic || 'https://ui-avatars.com/api/?name=' + item.createdBy.username }} 
                        style={styles.avatar} 
                    />
                    <Text style={styles.userName}>{item.createdBy.username}</Text>
                </View>
                <View style={styles.statsInfo}>
                    <View style={styles.statItem}>
                        <Ionicons name="eye-outline" size={14} color="#666" />
                        <Text style={styles.statText}>{item.totalViews}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.actionRow}>
                <TouchableOpacity 
                    style={styles.viewBtn} 
                    onPress={() => router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
                >
                    <Text style={styles.viewBtnText}>Details</Text>
                </TouchableOpacity>

                <View style={styles.controlBtns}>
                    <TouchableOpacity 
                        style={[styles.iconBtn, item.isVerified && styles.activeVerify]} 
                        onPress={() => handleToggleVerify(item._id, item.isVerified)}
                    >
                        <MaterialCommunityIcons 
                            name={item.isVerified ? "shield-check" : "shield-outline"} 
                            size={20} color={item.isVerified ? "#FFF" : "#666"} 
                        />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconBtn, item.isFeatured && styles.activeFeature]} 
                        onPress={() => handleToggleFeature(item._id, item.isFeatured)}
                    >
                        <MaterialCommunityIcons 
                            name={item.isFeatured ? "star" : "star-outline"} 
                            size={20} color={item.isFeatured ? "#FFF" : "#666"} 
                        />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item._id)}>
                        <Ionicons name="trash-outline" size={20} color={DANGER_COLOR} />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={ADMIN_PRIMARY} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            {/* ✅ Full Screen Action Loader Overlay */}
            <Modal transparent visible={actionLoading}>
                <View style={styles.modalOverlay}>
                    <View style={styles.loaderBox}>
                        <ActivityIndicator size="large" color={ADMIN_PRIMARY} />
                        <Text style={styles.loaderText}>Please Wait...</Text>
                    </View>
                </View>
            </Modal>
<View style={styles.topSafeOverlay} />
            <View style={styles.navHeader}>
                            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                                <Ionicons name="chevron-back" size={24} color={PRIMARY_GREEN} />
                            </TouchableOpacity>
                            <View style={{ width: 40 }} />
                        </View>
            
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerSubtitle}>System Control</Text>
                    <Text style={styles.headerTitle}>All Properties</Text>
                </View>
                <View style={styles.statsBox}>
                    <Text style={styles.statsNumber}>{stats.total}</Text>
                    <Text style={styles.statsLabel}>Total Items</Text>
                </View>
            </View>

            <FlatList
                data={properties}
                keyExtractor={item => item._id}
                renderItem={PropertyCard}
                contentContainerStyle={styles.listContainer}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.centered}>
                        <Text style={{ color: '#666' }}>No properties found.</Text>
                    </View>
                }
            />

            <View style={styles.bottomOverlay} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F1F5F9' },
   topSafeOverlay: { height: Platform.OS === 'android' ? StatusBar.currentHeight : 50, backgroundColor: '#F8FAF8' },
    bottomOverlay: { height: 20, backgroundColor: '#FFF' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    navHeader: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' 
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F9F9F9', justifyContent: 'center', alignItems: 'center' },
    navTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
    // Loader Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
    loaderBox: { backgroundColor: '#FFF', padding: 30, borderRadius: 20, alignItems: 'center', elevation: 10 },
    loaderText: { marginTop: 10, fontWeight: '700', color: ADMIN_PRIMARY },

    header: { 
        padding: 20, backgroundColor: '#FFF', flexDirection: 'row', 
        justifyContent: 'space-between', alignItems: 'center',
        borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
        elevation: 4
    },
    headerSubtitle: { fontSize: 12, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
    headerTitle: { fontSize: 24, fontWeight: '900', color: ADMIN_PRIMARY },
    statsBox: { backgroundColor: ADMIN_PRIMARY, padding: 10, borderRadius: 15, alignItems: 'center', minWidth: 80 },
    statsNumber: { color: '#FFF', fontSize: 18, fontWeight: '800' },
    statsLabel: { color: '#CBD5E1', fontSize: 10 },

    listContainer: { padding: 16, paddingBottom: 40 },
    card: { backgroundColor: '#FFF', borderRadius: 20, padding: 15, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
    cardTop: { flexDirection: 'row', gap: 15 },
    propertyImg: { width: 90, height: 90, borderRadius: 15 },
    mainDetails: { flex: 1, justifyContent: 'center' },
    badgeRow: { flexDirection: 'row', gap: 5, marginBottom: 5 },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    badgeText: { fontSize: 10, fontWeight: '800' },
    title: { fontSize: 16, fontWeight: '700', color: ADMIN_PRIMARY, marginBottom: 2 },
    price: { fontSize: 15, fontWeight: '800', color: SUCCESS_COLOR, marginBottom: 4 },
    location: { fontSize: 12, color: '#64748B' },

    userSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    userInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    avatar: { width: 24, height: 24, borderRadius: 12 },
    userName: { fontSize: 13, color: '#475569', fontWeight: '600' },
    statsInfo: { flexDirection: 'row', gap: 10 },
    statItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statText: { fontSize: 12, color: '#666' },

    actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15 },
    viewBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10, backgroundColor: '#F1F5F9' },
    viewBtnText: { fontSize: 13, fontWeight: '700', color: ADMIN_PRIMARY },
    controlBtns: { flexDirection: 'row', gap: 10 },
    iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F8FAFC', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
    deleteBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FEF2F2', justifyContent: 'center', alignItems: 'center' },
    
    activeVerify: { backgroundColor: SUCCESS_COLOR, borderColor: SUCCESS_COLOR },
    activeFeature: { backgroundColor: FEATURE_COLOR, borderColor: FEATURE_COLOR },
});

export default AdminProperties;
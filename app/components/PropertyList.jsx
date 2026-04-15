import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, FlatList, Image, TouchableOpacity,
    SafeAreaView, ActivityIndicator, Alert, StatusBar, Dimensions
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';

const { width, height } = Dimensions.get('window');
const ADMIN_PRIMARY = '#1E293B';
const SUCCESS_COLOR = '#10B981';
const FEATURE_COLOR = '#F59E0B';
const DANGER_COLOR = '#EF4444';

const AdminProperties = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false); // For full screen loader
    const [properties, setProperties] = useState([]);
    const [stats, setStats] = useState({ total: 0 });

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
                setStats({ total: res.data.data.totalProperties });
            }
        } catch (error) {
            Alert.alert("Error", "Could not fetch data.");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleAction = async (propertyId, currentStatus, type) => {
        setActionLoading(true); // Start full screen loader
        const endpoint = type === 'verify' ? 'verify-property' : 'feature-property';
        
        // Ensure keys match your backend (isVerified / isFeatured)
        const body = { 
            propertyId, 
            [type === 'verify' ? 'isVerified' : 'isFeatured']: !currentStatus 
        };

        try {
            const token = await AsyncStorage.getItem('userToken');
            const res = await axios.put(`${BASE_URL}/property/${endpoint}`, body, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data.success) {
                setProperties(prev => prev.map(p => 
                    p._id === propertyId 
                    ? { ...p, [type === 'verify' ? 'isVerified' : 'isFeatured']: !currentStatus } 
                    : p
                ));
            }
        } catch (error) {
            console.log("API Error:", error.response?.data);
            Alert.alert("Failed", error.response?.data?.message || "Something went wrong");
        } finally {
            setActionLoading(false); // Stop full screen loader
        }
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <Image source={{ uri: item.images[0] }} style={styles.propertyImg} />
                <View style={styles.mainDetails}>
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.price}>Rs. {item.price.toLocaleString()}</Text>
                    <View style={styles.badgeRow}>
                        {item.isVerified && <View style={styles.vBadge}><Text style={styles.vText}>Verified</Text></View>}
                        {item.isFeatured && <View style={styles.fBadge}><Text style={styles.fText}>Featured</Text></View>}
                    </View>
                </View>
            </View>

            <View style={styles.actionRow}>
                <TouchableOpacity 
                    style={styles.viewBtn} 
                    onPress={() => router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
                >
                    <Text style={styles.viewBtnText}>View</Text>
                </TouchableOpacity>

                <View style={styles.controlBtns}>
                    <TouchableOpacity 
                        style={[styles.iconBtn, item.isVerified && {backgroundColor: SUCCESS_COLOR}]} 
                        onPress={() => handleToggleAction(item._id, item.isVerified, 'verify')}
                    >
                        <MaterialCommunityIcons name="shield-check" size={20} color={item.isVerified ? "#FFF" : "#666"} />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconBtn, item.isFeatured && {backgroundColor: FEATURE_COLOR}]} 
                        onPress={() => handleToggleAction(item._id, item.isFeatured, 'feature')}
                    >
                        <MaterialCommunityIcons name="star" size={20} color={item.isFeatured ? "#FFF" : "#666"} />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* ✅ HEADER WITH BACK BUTTON & CENTER HEADING */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={28} color={ADMIN_PRIMARY} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Admin Panel</Text>
                <View style={{ width: 40 }} /> 
            </View>

            {/* ✅ FULL SCREEN LOADER */}
            {actionLoading && (
                <View style={styles.fullScreenLoader}>
                    <View style={styles.loaderContent}>
                        <ActivityIndicator size="large" color="#FFF" />
                        <Text style={styles.loaderText}>Updating Status...</Text>
                    </View>
                </View>
            )}

            {loading ? (
                <ActivityIndicator size="large" color={ADMIN_PRIMARY} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={properties}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                    ListHeaderComponent={<Text style={styles.totalText}>Total Properties: {stats.total}</Text>}
                />
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        backgroundColor: '#FFF',
        elevation: 2,
    },
    headerTitle: { fontSize: 18, fontWeight: '800', color: ADMIN_PRIMARY, textAlign: 'center' },
    backBtn: { padding: 5 },
    
    // Full Screen Loader
    fullScreenLoader: {
        position: 'absolute',
        zIndex: 999,
        width: width,
        height: height,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loaderContent: { alignItems: 'center' },
    loaderText: { color: '#FFF', marginTop: 10, fontWeight: '600' },

    list: { padding: 15 },
    totalText: { fontSize: 14, color: '#64748B', marginBottom: 15, fontWeight: '600' },
    card: { backgroundColor: '#FFF', borderRadius: 15, padding: 12, marginBottom: 15, elevation: 1 },
    cardTop: { flexDirection: 'row', gap: 12 },
    propertyImg: { width: 70, height: 70, borderRadius: 10 },
    mainDetails: { flex: 1 },
    title: { fontSize: 15, fontWeight: '700', color: ADMIN_PRIMARY },
    price: { fontSize: 14, color: SUCCESS_COLOR, fontWeight: '800', marginVertical: 2 },
    badgeRow: { flexDirection: 'row', gap: 5 },
    vBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    vText: { color: SUCCESS_COLOR, fontSize: 10, fontWeight: 'bold' },
    fBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    fText: { color: FEATURE_COLOR, fontSize: 10, fontWeight: 'bold' },
    
    actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, alignItems: 'center' },
    viewBtn: { paddingHorizontal: 15, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1F5F9' },
    viewBtnText: { fontSize: 12, fontWeight: '700', color: ADMIN_PRIMARY },
    controlBtns: { flexDirection: 'row', gap: 10 },
    iconBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
});

export default AdminProperties;
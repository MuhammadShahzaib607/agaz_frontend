import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, ScrollView, Image, TouchableOpacity, 
    Dimensions, ActivityIndicator, Platform, StatusBar, Linking 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../utils/constants';

const { width } = Dimensions.get('window');
const PRIMARY_GREEN = '#1B5E20';

const PropertyDetails = () => {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeImage, setActiveImage] = useState(0);

    const fetchData = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            const headers = { Authorization: `Bearer ${token}` };

            // 1. Fetch Property Details
            const res = await axios.get(`${BASE_URL}/property/${id}`, { headers });
            setProperty(res.data.data);

            // 2. Track View API call
            await axios.post(`${BASE_URL}/property/track-view`, { propertyId: id }, { headers });

        } catch (error) {
            console.error("Error fetching details:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [id]);

    if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={PRIMARY_GREEN} /></View>;
    if (!property) return <View style={styles.center}><Text>Property not found</Text></View>;

    const InfoCard = ({ icon, label, value, mdi = false }) => (
        <View style={styles.infoCard}>
            {mdi ? <MaterialCommunityIcons name={icon} size={24} color={PRIMARY_GREEN} /> 
                 : <Ionicons name={icon} size={24} color={PRIMARY_GREEN} />}
            <Text style={styles.infoValue}>{value}</Text>
            <Text style={styles.infoLabel}>{label}</Text>
        </View>
    );

    const FeatureItem = ({ label, status }) => (
        <View style={[styles.featureBadge, { opacity: status ? 1 : 0.4 }]}>
            <Ionicons name={status ? "checkmark-circle" : "close-circle"} size={18} color={status ? PRIMARY_GREEN : "#666"} />
            <Text style={[styles.featureText, { color: status ? "#333" : "#999" }]}>{label}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Image Slider Section */}
                <View style={styles.imageHeader}>
                    <ScrollView 
                        horizontal pagingEnabled 
                        showsHorizontalScrollIndicator={false}
                        onScroll={(e) => {
                            const slide = Math.ceil(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width);
                            if (slide !== activeImage) setActiveImage(slide);
                        }}
                    >
                        {property.images.map((img, index) => (
                            <Image key={index} source={{ uri: img }} style={styles.mainImage} />
                        ))}
                    </ScrollView>
                    
                    {/* Back Button Overlay */}
                    <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                        <Ionicons name="arrow-back" size={24} color="black" />
                    </TouchableOpacity>

                    {/* Image Counter Badge */}
                    <View style={styles.imageCounter}>
                        <Text style={styles.counterText}>{activeImage + 1} / {property.images.length}</Text>
                    </View>
                </View>

                <View style={styles.contentContainer}>
                    {/* Header Info */}
                    <View style={styles.headerInfo}>
                        <View style={styles.purposeTag}><Text style={styles.purposeText}>{property.purpose}</Text></View>
                        <Text style={styles.priceText}>Rs. {property.price.toLocaleString()}</Text>
                        <Text style={styles.titleText}>{property.title}</Text>
                        <View style={styles.locationRow}>
                            <Ionicons name="location" size={18} color={PRIMARY_GREEN} />
                            <Text style={styles.locationText}>{property.address}, {property.city}</Text>
                        </View>
                    </View>

                    {/* Quick Stats Grid */}
                    <View style={styles.statsGrid}>
                        <InfoCard icon="bed-double-outline" label="Bedrooms" value={property.bedrooms} mdi />
                        <InfoCard icon="shower" label="Bathrooms" value={property.bathrooms} mdi />
                        <InfoCard icon="arrow-expand-all" label={property.sizePostfix} value={property.areaSize} mdi />
                        <InfoCard icon="car" label="Parking" value={property.parking || 0} mdi />
                    </View>

                    {/* Description */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Description</Text>
                        <Text style={styles.descText}>{property.desc}</Text>
                    </View>

                    {/* Amenities & Features */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Utilities & Features</Text>
                        <View style={styles.featuresGrid}>
                            <FeatureItem label="Electricity" status={property.utilities.electricity} />
                            <FeatureItem label="Gas" status={property.utilities.gas} />
                            <FeatureItem label="Water" status={property.utilities.water} />
                            <FeatureItem label="CCTV" status={property.security.cctv} />
                            <FeatureItem label="Guard" status={property.security.guard} />
                            <FeatureItem label="Garden" status={property.extraFeatures.garden} />
                            <FeatureItem label="Pool" status={property.extraFeatures.swimmingPool} />
                            <FeatureItem label="Gym" status={property.extraFeatures.gym} />
                        </View>
                    </View>

                    {/* Owner Info */}
                    <View style={styles.ownerCard}>
                        <View style={styles.ownerInfo}>
                            <View style={styles.avatar}><Text style={styles.avatarText}>{property.createdBy.username[0]}</Text></View>
                            <View>
                                <Text style={styles.ownerName}>{property.createdBy.username}</Text>
                                <Text style={styles.ownerRole}>Property Owner</Text>
                            </View>
                        </View>
                        <TouchableOpacity 
                            style={styles.callBtn} 
                            onPress={() => Linking.openURL(`tel:${property.phone}`)}
                        >
                            <Ionicons name="call" size={20} color="white" />
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
            
            {/* Bottom Floating Action */}
            <View style={styles.bottomBar}>
                {/* <TouchableOpacity style={styles.whatsappBtn} onPress={() => Linking.openURL(`whatsapp://send?phone=${property.phone}`)}>
                    <MaterialCommunityIcons name="whatsapp" size={24} color="white" />
                    <Text style={styles.btnText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.bookBtn}>
                    <Text style={styles.btnText}>Book Visit</Text>
                </TouchableOpacity> */}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    imageHeader: { height: 350, position: 'relative' },
    mainImage: { width: width, height: 350, resizeMode: 'cover' },
    backBtn: { 
        position: 'absolute', top: 50, left: 20, width: 45, height: 45, 
        backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 15, 
        justifyContent: 'center', alignItems: 'center', zIndex: 10 
    },
    imageCounter: {
        position: 'absolute', bottom: 20, right: 20, 
        backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, 
        paddingVertical: 6, borderRadius: 20
    },
    counterText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
    contentContainer: { 
        padding: 20, borderTopLeftRadius: 30, borderTopRightRadius: 30, 
        backgroundColor: '#FFF', marginTop: 30 
    },
    headerInfo: { marginBottom: 20 },
    purposeTag: { 
        backgroundColor: '#E8F5E9', alignSelf: 'flex-start', 
        paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, marginBottom: 10 
    },
    purposeText: { color: PRIMARY_GREEN, fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
    priceText: { fontSize: 28, fontWeight: '900', color: PRIMARY_GREEN },
    titleText: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', marginVertical: 5 },
    locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
    locationText: { color: '#666', marginLeft: 5, fontSize: 14 },
    statsGrid: { 
        flexDirection: 'row', justifyContent: 'space-between', 
        backgroundColor: '#F8FAF8', padding: 15, borderRadius: 20, marginVertical: 10 
    },
    infoCard: { alignItems: 'center', flex: 1 },
    infoValue: { fontSize: 16, fontWeight: '800', color: '#333', marginTop: 5 },
    infoLabel: { fontSize: 11, color: '#888', marginTop: 2 },
    section: { marginVertical: 15 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A', marginBottom: 10 },
    descText: { fontSize: 15, color: '#555', lineHeight: 22 },
    featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    featureBadge: { 
        flexDirection: 'row', alignItems: 'center', gap: 6, 
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, 
        backgroundColor: '#F8FAF8', borderWidth: 1, borderColor: '#EEE' 
    },
    featureText: { fontSize: 13, fontWeight: '600' },
    ownerCard: { 
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        padding: 15, backgroundColor: '#F8FAF8', borderRadius: 20, marginTop: 10, marginBottom: 40
    },
    ownerInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: PRIMARY_GREEN, justifyContent: 'center', alignItems: 'center' },
    avatarText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    ownerName: { fontSize: 16, fontWeight: '700', color: '#333' },
    ownerRole: { fontSize: 12, color: '#777' },
    callBtn: { width: 45, height: 45, borderRadius: 22, backgroundColor: PRIMARY_GREEN, justifyContent: 'center', alignItems: 'center' },
    bottomBar: { 
        position: 'absolute', bottom: 0, width: width, backgroundColor: 'white', 
        height: 40, flexDirection: 'row', gap: 15, borderTopWidth: 1, borderColor: '#EEE' 
    },
    whatsappBtn: { 
        flex: 1, backgroundColor: '#25D366', flexDirection: 'row', 
        justifyContent: 'center', alignItems: 'center', gap: 8, padding: 15, borderRadius: 15 
    },
    bookBtn: { flex: 1, backgroundColor: PRIMARY_GREEN, justifyContent: 'center', alignItems: 'center', padding: 15, borderRadius: 15 },
    btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});

export default PropertyDetails;
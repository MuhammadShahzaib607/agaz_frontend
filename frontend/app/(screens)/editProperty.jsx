import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, TextInput, ScrollView, TouchableOpacity,
    SafeAreaView, StatusBar, ActivityIndicator, Alert, Platform, Dimensions
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../utils/constants';

const PRIMARY_GREEN = '#1B5E20';
const { width } = Dimensions.get('window');

const editProperty = () => {
    const router = useRouter();
    const { id } = useLocalSearchParams(); 

    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const [formData, setFormData] = useState({
        title: '', desc: '', price: '', address: '', city: '', state: '', country: 'Pakistan', phone: '',
        bedrooms: '', bathrooms: '', areaSize: '', parking: '',
        propertyType: 'House', purpose: 'For Sale', sizePostfix: 'Marla', status: 'Available',
        utilities: { electricity: false, gas: false, water: false },
        security: { cctv: false, guard: false, gatedCommunity: false },
        extraFeatures: { gym: false, swimmingPool: false, garden: false, kidsPlayArea: false }
    });

    // Fetch existing property data
    useEffect(() => {
        const fetchPropertyData = async () => {
            try {
                const token = await AsyncStorage.getItem('userToken');
            const headers = { Authorization: `Bearer ${token}` };

            const res = await axios.get(`${BASE_URL}/property/${id}`, { headers });
                const data = res.data.data;
                
                // Map API data to our state structure
                setFormData({
                    ...data,
                    price: data.price.toString(),
                    bedrooms: data.bedrooms?.toString(),
                    bathrooms: data.bathrooms?.toString(),
                    areaSize: data.areaSize?.toString(),
                    parking: data.parking?.toString(),
                });
            } catch (error) {
                Alert.alert("Error", "Failed to load property data");
                router.back();
            } finally {
                setLoading(false);
            }
        };
        fetchPropertyData();
    }, [id]);

    const handleInputChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleNestedChange = (category, field) => {
        setFormData(prev => ({
            ...prev,
            [category]: {
                ...prev[category],
                [field]: !prev[category][field]
            }
        }));
    };

    const handleUpdate = async () => {
        setUpdating(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await axios.put(`${BASE_URL}/property/edit-property`, 
                { propertyId: id, ...formData }, 
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data.success) {
                Alert.alert("Success", "Property updated successfully!", [
                    { text: "OK", onPress: () => router.back() }
                ]);
            }
        } catch (error) {
            Alert.alert("Update Failed", error.response?.data?.message || "Something went wrong");
        } finally {
            setUpdating(false);
        }
    };

    const SectionHeader = ({ title, icon }) => (
        <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name={icon} size={20} color={PRIMARY_GREEN} />
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
    );

    const CustomCheckbox = ({ label, isActive, onPress }) => (
        <TouchableOpacity style={[styles.checkbox, isActive && styles.checkboxActive]} onPress={onPress}>
            <Ionicons name={isActive ? "checkbox" : "square-outline"} size={20} color={isActive ? PRIMARY_GREEN : "#999"} />
            <Text style={[styles.checkboxLabel, isActive && styles.checkboxLabelActive]}>{label}</Text>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color={PRIMARY_GREEN} />
                <Text style={{ marginTop: 10, color: '#666' }}>Fetching details...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.topOverlay} />

            {/* Header */}
            <View style={styles.navHeader}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color={PRIMARY_GREEN} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Edit Property</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                
                {/* Basic Information */}
                <SectionHeader title="Basic Information" icon="information-outline" />
                <TextInput 
                    style={styles.input} placeholder="Property Title" 
                    placeholderTextColor="gray"
                    value={formData.title} onChangeText={(v) => handleInputChange('title', v)} 
                />
                <TextInput 
                    style={[styles.input, styles.textArea]} placeholder="Description" 
                    placeholderTextColor="gray"
                    multiline numberOfLines={4} value={formData.desc} 
                    onChangeText={(v) => handleInputChange('desc', v)} 
                />
                
                <View style={styles.row}>
                    <TextInput 
                        style={[styles.input, { flex: 1 }]} placeholder="Price (Rs)" 
                        placeholderTextColor="gray"
                        keyboardType="numeric" value={formData.price} 
                        onChangeText={(v) => handleInputChange('price', v)} 
                    />
                    <TextInput 
                        style={[styles.input, { flex: 1, marginLeft: 10 }]} placeholder="Phone Number" 
                        placeholderTextColor="gray"
                        keyboardType="phone-pad" value={formData.phone} 
                        onChangeText={(v) => handleInputChange('phone', v)} 
                    />
                </View>

                {/* Location */}
                <SectionHeader title="Location Details" icon="map-marker-outline" />
                <TextInput 
                    style={styles.input} placeholder="Complete Address" placeholderTextColor="gray"
                    value={formData.address} onChangeText={(v) => handleInputChange('address', v)} 
                />
                <View style={styles.row}>
                    <TextInput 
                        style={[styles.input, { flex: 1 }]} placeholder="City" placeholderTextColor="gray"
                        value={formData.city} onChangeText={(v) => handleInputChange('city', v)} 
                    />
                    <TextInput 
                        style={[styles.input, { flex: 1, marginLeft: 10 }]} placeholder="State" placeholderTextColor="gray"
                        value={formData.state} onChangeText={(v) => handleInputChange('state', v)} 
                    />
                </View>

                {/* Specifications */}
                <SectionHeader title="Specifications" icon="home-outline" />
                <View style={styles.row}>
                    <TextInput 
                        style={[styles.input, { flex: 1 }]} placeholder="Area Size" 
                        keyboardType="numeric" value={formData.areaSize} 
                        onChangeText={(v) => handleInputChange('areaSize', v)} 
                    />
                    <TextInput 
                        style={[styles.input, { flex: 1, marginLeft: 10 }]} placeholder="Bedrooms" 
                        keyboardType="numeric" value={formData.bedrooms} 
                        onChangeText={(v) => handleInputChange('bedrooms', v)} 
                    />
                </View>

                {/* Toggles / Utilities */}
                <SectionHeader title="Utilities" icon="flash-outline" />
                <View style={styles.checkboxContainer}>
                    {Object.keys(formData.utilities).map((key) => (
                        <CustomCheckbox 
                            key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} 
                            isActive={formData.utilities[key]} 
                            onPress={() => handleNestedChange('utilities', key)} 
                        />
                    ))}
                </View>

                <SectionHeader title="Security & Extras" icon="shield-check-outline" />
                <View style={styles.checkboxContainer}>
                    <CustomCheckbox 
                        label="CCTV" isActive={formData.security.cctv} 
                        onPress={() => handleNestedChange('security', 'cctv')} 
                    />
                    <CustomCheckbox 
                        label="Guard" isActive={formData.security.guard} 
                        onPress={() => handleNestedChange('security', 'guard')} 
                    />
                    <CustomCheckbox 
                        label="Gym" isActive={formData.extraFeatures.gym} 
                        onPress={() => handleNestedChange('extraFeatures', 'gym')} 
                    />
                    <CustomCheckbox 
                        label="Garden" isActive={formData.extraFeatures.garden} 
                        onPress={() => handleNestedChange('extraFeatures', 'garden')} 
                    />
                </View>

                {/* Update Button */}
                <TouchableOpacity 
                    style={[styles.updateBtn, updating && { opacity: 0.7 }]} 
                    onPress={handleUpdate} disabled={updating}
                >
                    {updating ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Text style={styles.updateBtnText}>Save Changes</Text>
                            <Ionicons name="cloud-upload-outline" size={20} color="white" />
                        </>
                    )}
                </TouchableOpacity>

            </ScrollView>
            <View style={styles.bottomOverlay} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    topOverlay: { height: Platform.OS === 'ios' ? 40 : StatusBar.currentHeight, backgroundColor: '#FFF' },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    navHeader: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' 
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F9F9F9', justifyContent: 'center', alignItems: 'center' },
    navTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
    scrollContent: { padding: 20, paddingBottom: 100 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 12 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: PRIMARY_GREEN },
    input: { 
        backgroundColor: '#F7F8F7', borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, 
        fontSize: 15, color: '#333', marginBottom: 15, borderWidth: 1, borderColor: '#ECECEC' 
    },
    textArea: { height: 100, textAlignVertical: 'top' },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    checkboxContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
    checkbox: { 
        flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, 
        paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#EEE', backgroundColor: '#F9F9F9' 
    },
    checkboxActive: { borderColor: PRIMARY_GREEN, backgroundColor: '#E8F5E9' },
    checkboxLabel: { fontSize: 13, color: '#777', fontWeight: '500' },
    checkboxLabelActive: { color: PRIMARY_GREEN, fontWeight: '700' },
    updateBtn: { 
        backgroundColor: PRIMARY_GREEN, borderRadius: 15, height: 55, flexDirection: 'row', 
        justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 40,
        elevation: 4, shadowColor: PRIMARY_GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5
    },
    updateBtnText: { color: 'white', fontSize: 16, fontWeight: '700' },
    bottomOverlay: { height: 30, backgroundColor: '#FFF', position: 'absolute', bottom: 0, width: width }
});

export default editProperty;
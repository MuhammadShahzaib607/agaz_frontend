import React, { useState } from 'react';
import { 
    View, Text, TextInput, ScrollView, TouchableOpacity, 
    StyleSheet, Image, Alert, ActivityIndicator, SafeAreaView, Modal, FlatList, StatusBar,
    Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BASE_URL } from '../utils/constants';
import { useRouter } from 'expo-router';

const ListProperty = ({ navigation }) => {
    const [loading, setLoading] = useState(false);
    const [selectedImages, setSelectedImages] = useState([]);
    const [previewMode, setPreviewMode] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [currentField, setCurrentField] = useState(null);
    const router = useRouter()

    const [formData, setFormData] = useState({
        title: '', desc: '', price: '', address: '', city: '', state: '', country: 'Pakistan', phone: '',
        bedrooms: '', bathrooms: '', areaSize: '', parking: '',
        propertyType: 'House', purpose: 'For Sale', sizePostfix: 'Marla', status: 'Available',
        utilities: { electricity: false, gas: false, water: false },
        security: { cctv: false, guard: false, gatedCommunity: false },
        extraFeatures: { gym: false, swimmingPool: false, garden: false, kidsPlayArea: false }
    });

    const dropdownData = {
        propertyType: ['House', 'Apartment', 'Plot', 'Commercial', 'Office'],
        purpose: ['For Sale', 'For Rent'],
        sizePostfix: ['Marla', 'Kanal', 'Sq. Ft.', 'Sq. Yd.'],
        status: ['Available', 'Sold', 'Pending']
    };

    const pickImages = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: true,
            selectionLimit: 5,
            quality: 0.7,
        });

        if (!result.canceled) {
            setSelectedImages(result.assets);
            setPreviewMode(false);
        }
    };

    const uploadImagesToCloudinary = async () => {
        const imageUrls = [];
        for (const img of selectedImages) {
            const data = new FormData();
            
            if (Platform.OS === 'web') {
                const response = await fetch(img.uri);
                const blob = await response.blob();
                data.append('file', blob);
            } else {
                data.append('file', { uri: img.uri, type: 'image/jpeg', name: 'property.jpg' });
            }
            
            data.append('upload_preset', 'RealState_AGAZ');
            data.append('cloud_name', 'djibo67mg');

            try {
                const res = await fetch('https://api.cloudinary.com/v1_1/djibo67mg/image/upload', {
                    method: 'POST',
                    body: data,
                });
                const file = await res.json();
                if (file.secure_url) imageUrls.push(file.secure_url);
            } catch (err) { 
                console.log("Cloudinary Error:", err); 
            }
        }
        return imageUrls;
    };

    const handleListProperty = async () => {
        // Strict Validation (Sab required fields jo schema mein hain)
        if (!formData.title || !formData.price || !formData.address || !formData.city || !formData.areaSize || !formData.phone || !formData.desc) {
            return Alert.alert("Missing Fields", "Please fill all required fields including Description and Phone.");
        }
        
        if (selectedImages.length === 0) {
            return Alert.alert("Images Required", "Please select at least one image.");
        }
        
        setLoading(true);
        try {
            const uploadedUrls = await uploadImagesToCloudinary();
            const token = await AsyncStorage.getItem('userToken');

            // --- DATA SANITIZATION (Exact match for your Schema) ---
            const finalData = { 
                ...formData,
                state: formData.state || 'N/A', // Schema requires string
                country: formData.country || 'Pakistan',
                images: uploadedUrls,
                price: Number(formData.price),
                bedrooms: Number(formData.bedrooms) || 0,
                bathrooms: Number(formData.bathrooms) || 0,
                areaSize: Number(formData.areaSize),
                parking: Number(formData.parking) || 0
            };

            const res = await axios.post(`${BASE_URL}/property/list-property`, finalData, {
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (res.data.success) {
                Alert.alert("Success", "Property listed successfully!");
               router.dismissTo("/")
            }
        } catch (error) {
            const apiErr = error.response?.data?.message || "Check your internet or fields.";
            // Alert.alert("Error", apiErr);
            console.log("Full Error Detail:", error.response?.data);
        } finally { 
            setLoading(false); 
        }
    };

    const openDropdown = (field) => {
        setCurrentField(field);
        setModalVisible(true);
    };

    const selectOption = (option) => {
        setFormData({ ...formData, [currentField]: option });
        setModalVisible(false);
    };

    const Checkbox = ({ label, value, onPress, icon }) => (
        <TouchableOpacity style={[styles.chip, value && styles.chipActive]} onPress={onPress}>
            <MaterialCommunityIcons name={icon} size={18} color={value ? '#fff' : '#4CAF50'} />
            <Text style={[styles.chipText, value && styles.chipTextActive]}>{label}</Text>
        </TouchableOpacity>
    );

    const CustomPicker = ({ label, value, field }) => (
        <TouchableOpacity style={styles.pickerBox} onPress={() => openDropdown(field)}>
            <Text style={styles.pickerLabel}>{label}</Text>
            <View style={styles.pickerInner}>
                <Text style={styles.pickerValue}>{value}</Text>
                <MaterialCommunityIcons name="chevron-down" size={20} color="#666" />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <View style={styles.topOverlay} />

<View style={styles.navHeader}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color="#1B5E20" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>List Property</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                <View style={styles.section}>
                    <Text style={styles.sectionHeading}>Images</Text>
                    {selectedImages.length > 0 && !previewMode ? (
                        <TouchableOpacity style={styles.doneBtn} onPress={() => setPreviewMode(true)}>
                            <Text style={styles.doneBtnText}>Preview {selectedImages.length} Images</Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity style={styles.imageUploadBox} onPress={pickImages}>
                            <MaterialCommunityIcons name="cloud-upload" size={40} color="#4CAF50" />
                            <Text style={styles.uploadText}>Upload Photos</Text>
                        </TouchableOpacity>
                    )}
                    {previewMode && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewScroll}>
                            {selectedImages.map((img, index) => (
                                <Image key={index} source={{ uri: img.uri }} style={styles.previewImg} />
                            ))}
                            <TouchableOpacity style={[styles.previewImg, styles.addMoreImg]} onPress={pickImages}>
                                <MaterialCommunityIcons name="plus" size={30} color="#4CAF50" />
                            </TouchableOpacity>
                        </ScrollView>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionHeading}>Basic Details</Text>
                    <TextInput placeholder="Property Title" placeholderTextColor="gray" style={styles.input} onChangeText={(v) => setFormData({...formData, title: v})} />
                    <TextInput placeholder="Description" placeholderTextColor="gray" multiline numberOfLines={4} style={[styles.input, {height: 80, textAlignVertical: 'top'}]} onChangeText={(v) => setFormData({...formData, desc: v})} />
                    <View style={styles.row}>
                        <TextInput placeholder="Price (PKR)" placeholderTextColor="gray" keyboardType="numeric" style={[styles.input, {flex: 1}]} onChangeText={(v) => setFormData({...formData, price: v})} />
                        <TextInput placeholder="Phone No" placeholderTextColor="gray" keyboardType="phone-pad" style={[styles.input, {flex: 1, marginLeft: 10}]} onChangeText={(v) => setFormData({...formData, phone: v})} />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionHeading}>Specifications</Text>
                    <View style={styles.row}>
                        <TextInput placeholder="Bedrooms" placeholderTextColor="gray" keyboardType="numeric" style={[styles.input, {flex: 1}]} onChangeText={(v) => setFormData({...formData, bedrooms: v})} />
                        <TextInput placeholder="Bathrooms" placeholderTextColor="gray" keyboardType="numeric" style={[styles.input, {flex: 1, marginLeft: 10}]} onChangeText={(v) => setFormData({...formData, bathrooms: v})} />
                    </View>
                    <View style={styles.row}>
                        <TextInput placeholder="Area Size" placeholderTextColor="gray" keyboardType="numeric" style={[styles.input, {flex: 1}]} onChangeText={(v) => setFormData({...formData, areaSize: v})} />
                        <TextInput placeholder="Parking" placeholderTextColor="gray" keyboardType="numeric" style={[styles.input, {flex: 1, marginLeft: 10}]} onChangeText={(v) => setFormData({...formData, parking: v})} />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionHeading}>Property Types & Status</Text>
                    <View style={styles.row}>
                        <CustomPicker label="Type" value={formData.propertyType} field="propertyType" />
                        <CustomPicker label="Purpose" value={formData.purpose} field="purpose" />
                    </View>
                    <View style={styles.row}>
                        <CustomPicker label="Unit" value={formData.sizePostfix} field="sizePostfix" />
                        <CustomPicker label="Status" value={formData.status} field="status" />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionHeading}>Location</Text>
                    <TextInput placeholder="Full Address" placeholderTextColor="gray" style={styles.input} onChangeText={(v) => setFormData({...formData, address: v})} />
                    <View style={styles.row}>
                        <TextInput placeholder="City" placeholderTextColor="gray" style={[styles.input, {flex: 1}]} onChangeText={(v) => setFormData({...formData, city: v})} />
                        <TextInput placeholder="State" placeholderTextColor="gray" style={[styles.input, {flex: 1, marginLeft: 10}]} onChangeText={(v) => setFormData({...formData, state: v})} />
                    </View>
                    <TextInput placeholder="Country" placeholderTextColor="gray" value={formData.country} style={styles.input} onChangeText={(v) => setFormData({...formData, country: v})} />
                </View>

                <Text style={styles.sectionHeading}>Amenities & Features</Text>
                <View style={styles.checkboxContainer}>
                    <Checkbox label="Electricity" icon="flash" value={formData.utilities.electricity} onPress={() => setFormData({...formData, utilities: {...formData.utilities, electricity: !formData.utilities.electricity}})} />
                    <Checkbox label="Gas" icon="fire" value={formData.utilities.gas} onPress={() => setFormData({...formData, utilities: {...formData.utilities, gas: !formData.utilities.gas}})} />
                    <Checkbox label="Water" icon="water" value={formData.utilities.water} onPress={() => setFormData({...formData, utilities: {...formData.utilities, water: !formData.utilities.water}})} />
                    <Checkbox label="CCTV" icon="camera" value={formData.security.cctv} onPress={() => setFormData({...formData, security: {...formData.security, cctv: !formData.security.cctv}})} />
                    <Checkbox label="Guard" icon="shield-account" value={formData.security.guard} onPress={() => setFormData({...formData, security: {...formData.security, guard: !formData.security.guard}})} />
                    <Checkbox label="Gated" icon="gate" value={formData.security.gatedCommunity} onPress={() => setFormData({...formData, security: {...formData.security, gatedCommunity: !formData.security.gatedCommunity}})} />
                    <Checkbox label="Gym" icon="dumbbell" value={formData.extraFeatures.gym} onPress={() => setFormData({...formData, extraFeatures: {...formData.extraFeatures, gym: !formData.extraFeatures.gym}})} />
                    <Checkbox label="Pool" icon="pool" value={formData.extraFeatures.swimmingPool} onPress={() => setFormData({...formData, extraFeatures: {...formData.extraFeatures, swimmingPool: !formData.extraFeatures.swimmingPool}})} />
                    <Checkbox label="Garden" icon="flower" value={formData.extraFeatures.garden} onPress={() => setFormData({...formData, extraFeatures: {...formData.extraFeatures, garden: !formData.extraFeatures.garden}})} />
                    <Checkbox label="Play Area" icon="baby-face-outline" value={formData.extraFeatures.kidsPlayArea} onPress={() => setFormData({...formData, extraFeatures: {...formData.extraFeatures, kidsPlayArea: !formData.extraFeatures.kidsPlayArea}})} />
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleListProperty} disabled={loading}>
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit Listing</Text>}
                </TouchableOpacity>

                <View style={{height: 100}} />
            </ScrollView>

            <Modal transparent visible={modalVisible} animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalHeader}>Select {currentField}</Text>
                        <FlatList 
                            data={dropdownData[currentField]}
                            keyExtractor={(item) => item}
                            renderItem={({item}) => (
                                <TouchableOpacity style={styles.modalItem} onPress={() => selectOption(item)}>
                                    <Text style={styles.modalItemText}>{item}</Text>
                                </TouchableOpacity>
                            )}
                        />
                        <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
                            <Text style={styles.closeBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    topOverlay: { height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight + 10 },
    scrollContent: { padding: 20 },
   navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
    navTitle: { fontSize: 20, fontWeight: '900', color: '#1B5E20' },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    section: { marginBottom: 30 },
    sectionHeading: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 15, borderLeftWidth: 4, borderLeftColor: '#4CAF50', paddingLeft: 10 },
    input: { backgroundColor: '#F9F9F9', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#eee', fontSize: 15 },
    row: { flexDirection: 'row' },
    pickerBox: { flex: 1, marginBottom: 15, marginHorizontal: 5 },
    pickerLabel: { fontSize: 12, color: '#666', marginBottom: 5 },
    pickerInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9F9F9', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#eee' },
    pickerValue: { fontSize: 14, fontWeight: '600' },
    imageUploadBox: { height: 140, borderStyle: 'dashed', borderWidth: 2, borderColor: '#4CAF50', borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F8E9' },
    uploadText: { color: '#4CAF50', marginTop: 10, fontWeight: '700' },
    previewScroll: { marginTop: 15, flexDirection: 'row' },
    previewImg: { width: 110, height: 110, borderRadius: 15, marginRight: 12 },
    addMoreImg: { backgroundColor: '#F1F8E9', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#4CAF50', borderStyle: 'dashed' },
    doneBtn: { backgroundColor: '#4CAF50', padding: 16, borderRadius: 15, alignItems: 'center' },
    doneBtnText: { color: '#fff', fontWeight: 'bold' },
    checkboxContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 30 },
    chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 25, borderWidth: 1, borderColor: '#E8F5E9', backgroundColor: '#F9F9F9' },
    chipActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
    chipText: { color: '#666', marginLeft: 6, fontSize: 13 },
    chipTextActive: { color: '#fff' },
    submitBtn: { backgroundColor: '#1B5E20', padding: 20, borderRadius: 15, alignItems: 'center' },
    submitBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, maxHeight: '50%' },
    modalHeader: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    modalItem: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
    modalItemText: { fontSize: 16, textAlign: 'center' },
    closeBtn: { marginTop: 15, padding: 15, alignItems: 'center' },
    closeBtnText: { color: '#FF5252', fontWeight: 'bold' }
});

export default ListProperty;
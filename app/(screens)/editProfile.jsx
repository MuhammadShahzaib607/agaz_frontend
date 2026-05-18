import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, 
    Image, ActivityIndicator, Platform, StatusBar, Alert, KeyboardAvoidingView, FlatList 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BASE_URL } from '../utils/constants';

// Sample Data for Suggestions
const COUNTRIES = [
    "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
    "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia",
    "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cambodia", "Cameroon", "Canada",
    "Cape Verde", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia",
    "Cuba", "Cyprus", "Czech Republic", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador",
    "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia",
    "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guyana", "Haiti", "Honduras",
    "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Italy", "Jamaica",
    "Japan", "Jordan", "Kazakhstan", "Kenya", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho",
    "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali",
    "Malta", "Mauritania", "Mauritius", "Mexico", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique",
    "Myanmar", "Namibia", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "Norway",
    "Oman", "Pakistan", "Palestine", "Panama", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar",
    "Romania", "Russia", "Rwanda", "Saudi Arabia", "Senegal", "Serbia", "Singapore", "Slovakia", "Slovenia", "South Africa",
    "South Korea", "Spain", "Sri Lanka", "Sudan", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania",
    "Thailand", "Turkey", "Turkmenistan", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vietnam", "Yemen", "Zambia", "Zimbabwe"
];

const CITIES = [
    // Pakistan Cities
    "Karachi", "Lahore", "Faisalabad", "Rawalpindi", "Gujranwala", "Multan", "Hyderabad", "Peshawar", "Quetta", "Islamabad", 
    "Sargodha", "Sialkot", "Bahawalpur", "Sukkur", "Jhang", "Sheikhupura", "Larkana", "Gujrat", "Mardan", "Kasur", "Rahim Yar Khan", "Sahiwal", "Okara", "Wah Cantonment", "Dera Ghazi Khan",
    // UAE Cities
    "Dubai", "Abu Dhabi", "Sharjah", "Al Ain", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain",
    // India Cities
    "Mumbai", "Delhi", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Surat", "Pune", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal",
    // International
    "New York", "London", "Toronto", "Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Paris", "Berlin", "Tokyo", "Sydney", "Istanbul", "Moscow", "Singapore", "Kuala Lumpur", "Bangkok"
];

const EditProfileScreen = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [image, setImage] = useState(null);
    
    // Suggestion States
    const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
    const [showCitySuggestions, setShowCitySuggestions] = useState(false);

    const [formData, setFormData] = useState({
        firstName: '', lastName: '', phone: '', role: 'Buyer', 
        country: '', city: '', description: '', profilePic: ''
    });

    useEffect(() => {
        const loadUserData = async () => {
            try {
                const token = await AsyncStorage.getItem('userToken');
                const response = await axios.get(`${BASE_URL}/auth/get-me`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (response.data.success) {
                    const d = response.data.data;
                    setFormData({
                        firstName: d.firstName || '',
                        lastName: d.lastName || '',
                        phone: d.phone || '',
                        role: d.role || 'Buyer',
                        country: d.country || '',
                        city: d.city || '',
                        description: d.description || '',
                        profilePic: d.profilePic || ''
                    });
                    setImage(d.profilePic);
                }
            } catch (error) {
                Alert.alert("Error", "Failed to load user data");
            } finally {
                setFetching(false);
            }
        };
        loadUserData();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.7,
        });
        if (!result.canceled) setImage(result.assets[0].uri);
    };

    const uploadToCloudinary = async (fileUri) => {
        try {
            const data = new FormData();
            const uriParts = fileUri.split('.');
            const fileType = uriParts[uriParts.length - 1];

            data.append('file', {
                uri: Platform.OS === 'android' ? fileUri : fileUri.replace('file://', ''),
                type: `image/${fileType === 'png' ? 'png' : 'jpeg'}`, 
                name: `profile_pic.${fileType}`,
            });
            data.append('upload_preset', 'RealState_AGAZ');
            data.append('cloud_name', 'djibo67mg'); 

            const res = await fetch('https://api.cloudinary.com/v1_1/djibo67mg/image/upload', {
                method: 'POST',
                body: data,
            });
            const responseData = await res.json();
            return res.ok ? responseData.secure_url : null;
        } catch (err) {
            return null;
        }
    };

    const handleUpdate = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            let finalData = { ...formData };

            if (image && image !== formData.profilePic) {
                const uploadedUrl = await uploadToCloudinary(image);
                if (uploadedUrl) finalData.profilePic = uploadedUrl;
            }

            const response = await axios.put(`${BASE_URL}/auth/edit-user`, finalData, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                Alert.alert("Success", "Profile updated successfully!");
                router.replace('/profile');
            }
        } catch (error) {
            Alert.alert("Update Failed", error?.response?.data?.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    const renderSuggestions = (data, type) => {
        const filtered = data.filter(item => 
            item.toLowerCase().includes(formData[type].toLowerCase())
        );

        if (formData[type].length < 3 || filtered.length === 0) return null;

        return (
            <View style={styles.suggestionBox}>
                {filtered.map((item, index) => (
                    <TouchableOpacity 
                        key={index} 
                        style={styles.suggestionItem}
                        onPress={() => {
                            setFormData({...formData, [type]: item});
                            type === 'country' ? setShowCountrySuggestions(false) : setShowCitySuggestions(false);
                        }}
                    >
                        <Text style={styles.suggestionText}>{item}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    if (fetching) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#1B5E20" /></View>;

    return (
        <View style={styles.mainContainer}>
            {loading && (
                <View style={styles.fullScreenLoader}>
                    <ActivityIndicator size="large" color="#FFF" />
                    <Text style={styles.loaderText}>Updating your profile...</Text>
                </View>
            )}

            <View style={styles.topSafeOverlay} />
            
            <View style={styles.navHeader}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={24} color="#1B5E20" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Edit Profile</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    
                    <View style={styles.imagePickerSection}>
                        <View style={styles.imageWrapper}>
                            {image ? <Image source={{ uri: image }} style={styles.profilePreview} /> : 
                            <View style={styles.imagePlaceholder}><Ionicons name="person" size={50} color="#A5D6A7" /></View>}
                            <TouchableOpacity style={styles.cameraIcon} onPress={pickImage}><Ionicons name="camera" size={20} color="#FFF" /></TouchableOpacity>
                        </View>
                    </View>

                    {/* Role Switcher */}
                    <Text style={styles.label}>Select Your Role</Text>
                    <View style={styles.roleContainer}>
                        {['Buyer', 'Seller', 'Broker'].map((r) => (
                            <TouchableOpacity 
                                key={r} 
                                style={[styles.roleBtn, formData.role === r && styles.activeRoleBtn]}
                                onPress={() => setFormData({...formData, role: r})}
                            >
                                <Text style={[styles.roleBtnText, formData.role === r && styles.activeRoleBtnText]}>{r}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.inputGroup}>
                        <InputField label="First Name" value={formData.firstName} onChangeText={(t) => setFormData({...formData, firstName: t})} icon="account-outline" />
                        <InputField label="Last Name" value={formData.lastName} onChangeText={(t) => setFormData({...formData, lastName: t})} icon="account-outline" />
                        <InputField label="Phone Number" value={formData.phone} onChangeText={(t) => setFormData({...formData, phone: t})} icon="phone-outline" keyboardType="phone-pad" />
                        
                        {/* Country with Suggestions */}
                        <View style={{zIndex: 2000}}>
                            <InputField 
                                label="Country" 
                                value={formData.country} 
                                onChangeText={(t) => {
                                    setFormData({...formData, country: t});
                                    setShowCountrySuggestions(true);
                                }} 
                                icon="earth" 
                            />
                            {showCountrySuggestions && renderSuggestions(COUNTRIES, 'country')}
                        </View>``

                        {/* City with Suggestions */}
                        <View style={{zIndex: 1000}}>
                            <InputField 
                                label="City" 
                                placeholderTextColor="gray"
                                value={formData.city} 
                                onChangeText={(t) => {
                                    setFormData({...formData, city: t});
                                    setShowCitySuggestions(true);
                                }} 
                                icon="map-marker-outline" 
                            />
                            {showCitySuggestions && renderSuggestions(CITIES, 'city')}
                        </View>

                        <Text style={styles.label}>Description</Text>
                        <TextInput 
                            style={[styles.input, styles.textArea]} 
                            placeholderTextColor="gray"
                            multiline value={formData.description} 
                            onChangeText={(t) => setFormData({...formData, description: t})}
                            placeholder="Tell us about yourself..."
                        />
                    </View>

                    <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate}>
                        <Text style={styles.saveBtnText}>Save Changes</Text>
                    </TouchableOpacity>
                    <View style={{ height: 100 }} />
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const InputField = ({ label, value, onChangeText, icon, keyboardType = 'default' }) => (
    <View style={styles.fieldContainer}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name={icon} size={20} color="#2E7D32" style={styles.inputIcon} />
            <TextInput style={styles.input} value={value} placeholder={label} placeholderTextColor="gray" onChangeText={onChangeText} keyboardType={keyboardType} />
        </View>
    </View>
);

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#F8FAF8' },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    topSafeOverlay: { height: Platform.OS === 'android' ? StatusBar.currentHeight : 50, backgroundColor: '#F8FAF8' },
    fullScreenLoader: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 10000, justifyContent: 'center', alignItems: 'center' },
    loaderText: { color: '#FFF', marginTop: 10, fontWeight: 'bold' },
    navHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
    navTitle: { fontSize: 20, fontWeight: '900', color: '#1B5E20' },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
    scrollContent: { paddingHorizontal: 20 },
    imagePickerSection: { alignItems: 'center', marginVertical: 20 },
    imageWrapper: { position: 'relative' },
    profilePreview: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: '#FFF' },
    imagePlaceholder: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
    cameraIcon: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#1B5E20', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#FFF' },
    roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, marginTop: 5 },
    roleBtn: { flex: 1, height: 45, backgroundColor: '#FFF', borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginHorizontal: 4, borderWidth: 1, borderColor: '#E0E0E0' },
    activeRoleBtn: { backgroundColor: '#1B5E20', borderColor: '#1B5E20' },
    roleBtnText: { color: '#666', fontWeight: 'bold' },
    activeRoleBtnText: { color: '#FFF' },
    label: { fontSize: 13, fontWeight: 'bold', color: '#666', marginBottom: 5, marginLeft: 2 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E0E0E0', paddingHorizontal: 15 },
    input: { flex: 1, height: 50, color: '#333' },
    textArea: { height: 80, padding: 15, textAlignVertical: 'top', borderRadius: 12, borderWidth: 1, borderColor: '#E0E0E0' },
    saveBtn: { backgroundColor: '#1B5E20', height: 55, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 20 },
    saveBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
    suggestionBox: { backgroundColor: '#FFF', borderRadius: 10, elevation: 5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, marginTop: -10, marginBottom: 10, borderWidth: 1, borderColor: '#EEE' },
    suggestionItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    suggestionText: { fontSize: 14, color: '#333' },
    fieldContainer: { marginBottom: 15 }
});

export default EditProfileScreen;
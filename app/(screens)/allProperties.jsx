import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, FlatList, TouchableOpacity, 
    TextInput, Modal, ScrollView, ActivityIndicator, 
    Platform, StatusBar, Dimensions 
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';
import PropertyList from '../components/PropertyList';

const { width } = Dimensions.get('window');
const PRIMARY_COLOR = '#1B5E20';
const BG_COLOR = '#F8FAF8';

const AllProperties = () => {
    const router = useRouter();
    const [propertyData, setPropertyData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [showFilter, setShowFilter] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Full Filters State as per API requirements
    const [filters, setFilters] = useState({
        city: '', country: '', minPrice: '', maxPrice: '',
        bedrooms: '', bathrooms: '', minArea: '', maxArea: '',
        sizePostfix: '', propertyType: '', purpose: '',
        electricity: false, gas: false, water: false,
        guard: false, cctv: false, gatedCommunity: false,
        swimmingPool: false, gym: false, garden: false, kidsPlayArea: false
    });

    const fetchProperties = async (isNewLoad = false) => {
        try {
            if (isNewLoad) setLoading(true);
            const token = await AsyncStorage.getItem('userToken');
            
            const params = {
                page: isNewLoad ? 1 : page,
                limit: 10,
                ...filters
            };

            const response = await axios.get(`${BASE_URL}/property/all`, {
                params,
                headers: { Authorization: `Bearer ${token}` }
            });

            const { properties, totalPages: tPages } = response.data.data;
            setPropertyData(isNewLoad ? properties : [...propertyData, ...properties]);
            setTotalPages(tPages);
            if (isNewLoad) setPage(1);
        } catch (error) {
            console.error("Fetch Error:", error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProperties(true);
    }, [refreshTrigger]);

    const updateFilter = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const resetFilters = () => {
        setFilters({
            city: '', country: '', minPrice: '', maxPrice: '',
            bedrooms: '', bathrooms: '', minArea: '', maxArea: '',
            sizePostfix: '', propertyType: '', purpose: '',
            electricity: false, gas: false, water: false,
            guard: false, cctv: false, gatedCommunity: false,
            swimmingPool: false, gym: false, garden: false, kidsPlayArea: false
        });
    };

    // UI Helper Components
    const SectionTitle = ({ title }) => <Text style={styles.sectionTitle}>{title}</Text>;

    const FilterChip = ({ label, active, onPress }) => (
        <TouchableOpacity 
            style={[styles.chip, active && styles.activeChip]} 
            onPress={onPress}
        >
            <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Nav Bar */}
            <View style={styles.navBar}>
                <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="#1B5E20" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>EXPLORE</Text>
                <TouchableOpacity style={styles.navBtn} onPress={() => setShowFilter(true)}>
                    <Ionicons name="options-outline" size={24} color="#1B5E20" />
                </TouchableOpacity>
            </View>

            {/* Content Area */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                </View>
            ) : (
                <PropertyList data={propertyData} setLoading={setLoading} refreshTrigger={refreshTrigger} setRefreshTrigger={setRefreshTrigger} />
            )}

            {/* Bottom Safe Overlay */}
            <View style={styles.bottomBlur} />

            {/* Filter Modal */}
            <Modal visible={showFilter} animationType="slide" transparent={false}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity style={styles.navBtn} onPress={() => setShowFilter(false)}>
                            <Ionicons name="close" size={26} color={PRIMARY_COLOR} />
                        </TouchableOpacity>
                        <Text style={styles.navTitle}>FILTERS</Text>
                        <TouchableOpacity onPress={resetFilters}>
                            <Text style={styles.resetText}>Reset</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
                        
                        {/* Location Section */}
                        <SectionTitle title="Location" />
                        <View style={styles.inputRow}>
                            <TextInput 
                                placeholder="City (e.g. Karachi)" 
                                placeholderTextColor="gray"
                                style={styles.input} 
                                value={filters.city}
                                onChangeText={(v) => updateFilter('city', v)}
                            />
                            <TextInput 
                                placeholder="Country" 
                                placeholderTextColor="gray"
                                style={styles.input} 
                                value={filters.country}
                                onChangeText={(v) => updateFilter('country', v)}
                            />
                        </View>

                        {/* Price & Area Section */}
                        <SectionTitle title="Budget & Size" />
                        <View style={styles.inputRow}>
                            <TextInput placeholder="Min Price" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} onChangeText={(v)=>updateFilter('minPrice', v)} />
                            <TextInput placeholder="Max Price" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} onChangeText={(v)=>updateFilter('maxPrice', v)} />
                        </View>
                        <View style={styles.inputRow}>
                            <TextInput placeholder="Min Area" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} onChangeText={(v)=>updateFilter('minArea', v)} />
                            <TextInput placeholder="Max Area" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} onChangeText={(v)=>updateFilter('maxArea', v)} />
                        </View>

                        {/* Purpose & Type */}
                        {/* <SectionTitle title="Purpose" /> */}
                        {/* <View style={styles.chipRow}>
                            {['Sale', 'Rent'].map(p => (
                                <FilterChip key={p} label={p} active={filters.purpose === p} onPress={() => updateFilter('purpose', p)} />
                            ))}
                        </View> */}

                        {/* Rooms */}
                        <SectionTitle title="Rooms" />
                        <View style={styles.inputRow}>
                            <TextInput placeholder="Bedrooms" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} value={filters.bedrooms.toString()} onChangeText={(v)=>updateFilter('bedrooms', v)} />
                            <TextInput placeholder="Bathrooms" placeholderTextColor="gray" keyboardType="numeric" style={styles.input} value={filters.bathrooms.toString()} onChangeText={(v)=>updateFilter('bathrooms', v)} />
                        </View>

                        {/* Utilities & Features (API multi-checkbox logic) */}
                        <SectionTitle title="Utilities" />
                        <View style={styles.chipRow}>
                            <FilterChip label="Electricity" active={filters.electricity} onPress={() => updateFilter('electricity', !filters.electricity)} />
                            <FilterChip label="Gas" active={filters.gas} onPress={() => updateFilter('gas', !filters.gas)} />
                            <FilterChip label="Water" active={filters.water} onPress={() => updateFilter('water', !filters.water)} />
                        </View>

                        <SectionTitle title="Security" />
                        <View style={styles.chipRow}>
                            <FilterChip label="Guard" active={filters.guard} onPress={() => updateFilter('guard', !filters.guard)} />
                            <FilterChip label="CCTV" active={filters.cctv} onPress={() => updateFilter('cctv', !filters.cctv)} />
                            <FilterChip label="Gated Community" active={filters.gatedCommunity} onPress={() => updateFilter('gatedCommunity', !filters.gatedCommunity)} />
                        </View>

                        <SectionTitle title="Extra Amenities" />
                        <View style={[styles.chipRow, {marginBottom: 40}]}>
                            <FilterChip label="Pool" active={filters.swimmingPool} onPress={() => updateFilter('swimmingPool', !filters.swimmingPool)} />
                            <FilterChip label="Gym" active={filters.gym} onPress={() => updateFilter('gym', !filters.gym)} />
                            <FilterChip label="Garden" active={filters.garden} onPress={() => updateFilter('garden', !filters.garden)} />
                            <FilterChip label="Kids Area" active={filters.kidsPlayArea} onPress={() => updateFilter('kidsPlayArea', !filters.kidsPlayArea)} />
                        </View>
                    </ScrollView>

                    <TouchableOpacity style={styles.applyBtn} onPress={() => { setRefreshTrigger(t => t + 1); setShowFilter(false); }}>
                        <Text style={styles.applyBtnText}>APPLY FILTERS</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: BG_COLOR },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    navBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight + 10,
        paddingHorizontal: 20,
        paddingBottom: 15,
        backgroundColor: BG_COLOR,
    },
    navBtn: {
        width: 45,
        height: 45,
        borderRadius: 15,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    navTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: PRIMARY_COLOR,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    bottomBlur: {
        position: 'absolute',
        bottom: 0,
        height: 30,
        width: width,
        backgroundColor: BG_COLOR,
        opacity: 0.9,
    },
    // Modal Styles
    modalContainer: { flex: 1, backgroundColor: BG_COLOR, paddingTop: StatusBar.currentHeight },
    modalHeader: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 20, paddingBottom: 15, paddingTop: 20 
    },
    resetText: { color: 'red', fontWeight: 'bold' },
    filterScroll: { paddingHorizontal: 20, paddingBottom: 10  },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#666', marginTop: 20, marginBottom: 12, textTransform: 'uppercase' },
    inputRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
    input: { 
        flex: 1, backgroundColor: '#FFF', padding: 12, borderRadius: 12, 
        borderWidth: 1, borderColor: '#EEE', fontSize: 14 
    },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: { 
        paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10, 
        backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EEE' 
    },
    activeChip: { backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR },
    chipText: { color: '#444', fontSize: 13 },
    activeChipText: { color: '#FFF', fontWeight: 'bold' },
    applyBtn: { 
        backgroundColor: PRIMARY_COLOR, margin: 20, padding: 18, 
        borderRadius: 15, alignItems: 'center', elevation: 5,
        marginBottom: 45
    },
    applyBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 }
});

export default AllProperties;
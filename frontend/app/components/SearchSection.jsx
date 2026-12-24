import React, { useState, useEffect } from 'react';
import { 
    View, Text, TextInput, TouchableOpacity, FlatList, 
    Image, ActivityIndicator, StyleSheet, Keyboard 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { BASE_URL } from '../utils/constants';

const SearchSection = ({ savedSearch, refreshTrigger, setRefreshTrigger }) => {
    const router = useRouter();
    const [searchText, setSearchText] = useState('');
    const [history, setHistory] = useState([]);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    
    // NEW: Featured Properties State
    const [featuredProperties, setFeaturedProperties] = useState([]);
    const [loadingFeatured, setLoadingFeatured] = useState(false);

    const [isFocused, setIsFocused] = useState(false);

    useEffect(() => {
        if (savedSearch) setHistory(savedSearch);
        fetchFeaturedProperties(); // Initial load par fetch
    }, [savedSearch]);

    const fetchFeaturedProperties = async () => {
        setLoadingFeatured(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await axios.get(`${BASE_URL}/property/featured-properties`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setFeaturedProperties(response.data.data.reverse() || response.data || []);
        } catch (error) {
            console.error("Featured Fetch Error:", error);
        } finally {
            setLoadingFeatured(false);
        }
    };

    const handleSearch = async () => {
        if (!searchText.trim()) return;
        
        Keyboard.dismiss();
        setIsFocused(false); 
        setLoading(true);
        setHasSearched(true);
        
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await axios.post(`${BASE_URL}/property/search-properties`, 
                { search: searchText },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setResults(response.data.data || response.data || []);
            setRefreshTrigger(!refreshTrigger);
        } catch (error) {
            console.error("Search Error:", error);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSavedSearchClick = (item) => {
        setSearchText(item);
        setIsFocused(false); 
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerWrapper}>
                <Text style={styles.title}>Search Properties</Text>
                <Text style={styles.subtitle}>Find your dream home by searching area, city, or society.</Text>
            </View>
            
            <View style={[styles.searchContainer, isFocused && styles.searchContainerFocused]}>
                <TextInput 
                    style={styles.input}
                    placeholder="Search area, society, city..."
                    placeholderTextColor="gray"
                    value={searchText}
                    onChangeText={setSearchText}
                    onFocus={() => setIsFocused(true)}
                />
                <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
                    <Ionicons name="search" size={20} color="#FFF" />
                </TouchableOpacity>
            </View>

            {isFocused && history.length > 0 && (
                <View style={styles.dropdown}>
                    {history.map((item, index) => (
                        <TouchableOpacity 
                            key={index} 
                            style={styles.dropdownItem} 
                            onPress={() => handleSavedSearchClick(item)}
                        >
                            <Ionicons name="time-outline" size={18} color="#666" style={{marginRight: 10}} />
                            <Text style={styles.dropdownText}>{item}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {loading || loadingFeatured ? (
                <ActivityIndicator size="large" color="#1B5E20" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={hasSearched ? results : featuredProperties}
                    keyExtractor={(item) => item._id}
                    scrollEnabled={false}
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <Image source={{ uri: item.images[0] }} style={styles.cardImage} />
                            <View style={styles.cardContent}>
                                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                                <Text style={styles.cardAddress} numberOfLines={1}>
                                    {item.description ? item.description.slice(0, 40) + "..." : item.address}
                                </Text>
                                <Text style={styles.priceText}>PKR {item?.price}</Text>
                                <TouchableOpacity 
                                    style={styles.detailsBtn}
                                    onPress={() => router.push({ pathname: '/propertyDetails', params: { id: item._id } })}
                                >
                                    <Text style={styles.detailsBtnText}>View Details</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    ListEmptyComponent={hasSearched && (
                        <Text style={styles.emptyText}>No properties found.</Text>
                    )}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { padding: 20, zIndex: 1 },
    headerWrapper: { marginBottom: 20 },
    title: { fontSize: 24, fontWeight: '900', color: '#1B5E20', textAlign: "center" },
    subtitle: { fontSize: 14, color: '#666', marginTop: 5, fontWeight: '500', paddingHorizontal: 20, textAlign: "center" },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 15, paddingHorizontal: 15, height: 55, elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5 },
    searchContainerFocused: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
    input: { flex: 1, fontSize: 16, color: '#333' },
    searchBtn: { backgroundColor: '#1B5E20', padding: 12, borderRadius: 10 },
    dropdown: { backgroundColor: '#FFF', borderBottomLeftRadius: 15, borderBottomRightRadius: 15, padding: 10, elevation: 5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, marginTop: -5, zIndex: 999 },
    dropdownItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10 },
    dropdownText: { fontSize: 15, color: '#333' },
    sectionHeading: { fontSize: 18, fontWeight: '800', color: '#1B5E20', marginTop: 25, marginBottom: 5 },
    card: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 15, marginTop: 20, padding: 10, elevation: 3 },
    cardImage: { width: 100, height: 100, borderRadius: 10 },
    cardContent: { flex: 1, marginLeft: 15, justifyContent: 'center' },
    cardTitle: { fontSize: 15, fontWeight: '800' },
    cardAddress: { fontSize: 12, color: '#666', marginTop: 4 },
    priceText: { fontSize: 13, fontWeight: '700', color: '#1B5E20', marginTop: 4 },
    detailsBtn: { marginTop: 10, backgroundColor: '#E8F5E9', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, alignSelf: 'flex-start' },
    detailsBtnText: { color: '#1B5E20', fontSize: 11, fontWeight: '700' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999' }
});

export default SearchSection;
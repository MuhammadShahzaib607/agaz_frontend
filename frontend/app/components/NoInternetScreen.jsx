import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const NoInternetScreen = ({ onRetry }) => {
    return (
        <View style={styles.container}>
            <View style={styles.iconCircle}>
                <Ionicons name="wifi-outline" size={60} color="#D32F2F" />
            </View>
            <Text style={styles.heading}>No Internet Connection</Text>
            <Text style={styles.subHeading}>
                Please check your Wi-Fi or mobile data and try again. AGAZ needs an active connection to fetch properties.
            </Text>
            
            <TouchableOpacity style={styles.button} onPress={onRetry}>
                <Text style={styles.buttonText}>Try Again</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', padding: 30 },
    iconCircle: { backgroundColor: '#FFEBEE', padding: 25, borderRadius: 100, marginBottom: 20 },
    heading: { fontSize: 22, fontWeight: '900', color: '#1B5E20', marginBottom: 10, textAlign: 'center' },
    subHeading: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 20, marginBottom: 30 },
    button: { backgroundColor: '#1B5E20', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 25, elevation: 2 },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' }
});

export default NoInternetScreen;
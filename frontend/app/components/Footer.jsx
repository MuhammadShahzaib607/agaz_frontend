import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const Footer = () => {
    const router = useRouter();
    const date = new Date()
    const year = date.getFullYear()

    return (
        <View style={styles.footerContainer}>
            {/* Branding Section */}
            <Text style={styles.brandName}>AGAZ</Text>
            <Text style={styles.tagline}>Your Trusted Property Partner</Text>

            {/* Social Media Section */}
            <View style={styles.socialRow}>
                <TouchableOpacity style={styles.iconBtn}><Ionicons name="logo-facebook" size={24} color="#1B5E20" /></TouchableOpacity>
                <TouchableOpacity style={styles.iconBtn}><Ionicons name="logo-instagram" size={24} color="#1B5E20" /></TouchableOpacity>
                <TouchableOpacity style={styles.iconBtn}><Ionicons name="logo-twitter" size={24} color="#1B5E20" /></TouchableOpacity>
                <TouchableOpacity style={styles.iconBtn}><Ionicons name="globe-outline" size={24} color="#1B5E20" /></TouchableOpacity>
            </View>

            {/* Copyright */}
            <View style={styles.divider} />
            <Text style={styles.copyright}>© {year} AGAZ. All rights reserved.</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    footerContainer: { 
        paddingVertical: 40, 
        paddingHorizontal: 20, 
        backgroundColor: '#FFFFFF', // Clean white background
        borderTopWidth: 1, 
        borderTopColor: '#E8F5E9',
        marginTop: 20 
    },
    brandName: { 
        fontSize: 22, fontWeight: '900', color: '#1B5E20', textAlign: 'center', marginBottom: 5 
    },
    tagline: { 
        fontSize: 12, color: '#666', textAlign: 'center', marginBottom: 25 
    },
    socialRow: { 
        flexDirection: 'row', justifyContent: 'center', marginBottom: 30 
    },
    iconBtn: { 
        marginHorizontal: 15, backgroundColor: '#E8F5E9', padding: 10, borderRadius: 50 
    },
    divider: { 
        height: 1, backgroundColor: '#E8F5E9', marginBottom: 20 
    },
    copyright: { 
        textAlign: 'center', fontSize: 12, color: '#999' 
    }
});

export default Footer;
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const PostPropertySection = () => {
    const router = useRouter();

    return (
        <View style={styles.container}>
            <Text style={styles.mainHeading}>Ready to start your journey?</Text>

            {/* Card 1: Post Ad Yourself (Free) */}
            <View style={styles.card}>
                <View style={styles.iconContainer}>
                    <Ionicons name="add-circle-outline" size={32} color="#1B5E20" />
                </View>
                <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>List Your Property for Free</Text>
                    <Text style={styles.cardDesc}>Post your ad in 3 easy steps and reach millions of verified buyers instantly.</Text>
                    <TouchableOpacity style={styles.btnOutline} onPress={() => router.push('/listProperty')}>
                        <Text style={styles.btnOutlineText}>Start Posting</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Card 2: Premium (Sell It For Me) */}
            <View style={[styles.card, styles.premiumCard]}>
                <View style={styles.iconContainer}>
                    <Ionicons name="rocket-outline" size={32} color="#FFFFFF" />
                </View>
                <View style={styles.cardContent}>
                    <Text style={[styles.cardTitle, {color: '#FFFFFF'}]}>AGAZ "Sell It For Me"</Text>
                    <Text style={[styles.cardDesc, {color: '#E8F5E9'}]}>Let our experts handle the hassle. Get premium leads, expert insights, and sell faster.</Text>
                    <TouchableOpacity style={styles.btnFilled} onPress={() => router.push('/allProperties')}>
                        <Text style={styles.btnFilledText}>Explore Premium</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { padding: 20, backgroundColor: '#FFFFFF' },
    mainHeading: { 
        fontSize: 22, fontWeight: '800', color: '#1B5E20', marginBottom: 20, textAlign: 'center' 
    },
    card: { 
        flexDirection: 'row', backgroundColor: '#FFFFFF', padding: 20, 
        borderRadius: 20, marginBottom: 15, elevation: 5,
        shadowColor: '#1B5E20', shadowOpacity: 0.1, shadowRadius: 10,
        borderWidth: 1, borderColor: '#E8F5E9'
    },
    premiumCard: { backgroundColor: '#1B5E20', borderColor: '#1B5E20' },
    iconContainer: { marginRight: 15, justifyContent: 'center' },
    cardContent: { flex: 1 },
    cardTitle: { fontSize: 18, fontWeight: '700', color: '#1B5E20', marginBottom: 6 },
    cardDesc: { fontSize: 14, color: '#666', marginBottom: 12, lineHeight: 20 },
    btnOutline: { 
        borderWidth: 1.5, borderColor: '#1B5E20', paddingVertical: 8, 
        borderRadius: 10, alignItems: 'center', width: '50%' 
    },
    btnOutlineText: { color: '#1B5E20', fontWeight: '600' },
    btnFilled: { 
        backgroundColor: '#FFFFFF', paddingVertical: 8, 
        borderRadius: 10, alignItems: 'center', width: '50%' 
    },
    btnFilledText: { color: '#1B5E20', fontWeight: '600' }
});

export default PostPropertySection;
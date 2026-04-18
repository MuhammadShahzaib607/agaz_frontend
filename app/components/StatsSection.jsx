import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const StatsSection = () => {
    const stats = [
        { title: "Active Users", value: "100k+", icon: "people" },
        { title: "For Sell", value: "20k+", icon: "pricetag" },
        { title: "For Rent", value: "36k+", icon: "home" },
        { title: "Successful", value: "17k+", icon: "checkmark-circle" },
    ];

    return (
        <View style={styles.sectionContainer}>
            <Text style={styles.heading}>Why Choose AGAZ?</Text>
            <Text style={styles.subheading}>Join thousands of satisfied users. Trusted, Secure, and Proven.</Text>

            <View style={styles.grid}>
                {stats.map((item, index) => (
                    <View key={index} style={styles.card}>
                        <Ionicons name={item.icon} size={28} color="#1B5E20" />
                        <Text style={styles.statValue}>{item.value}</Text>
                        <Text style={styles.statLabel}>{item.title}</Text>
                    </View>
                ))}
            </View>

            {/* Trust Badge */}
            <View style={styles.secureBadge}>
                <Ionicons name="shield-checkmark" size={20} color="#1B5E20" />
                <Text style={styles.secureText}> 100% Reliable & Secure Platform</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    sectionContainer: { 
        paddingVertical: 40, 
        paddingHorizontal: 20, 
        backgroundColor: '#F8F9FA', // Yeh background color section ko alag karega
        marginVertical: 10,
    },
    heading: { fontSize: 24, fontWeight: '800', color: '#1B5E20', textAlign: 'center' },
    subheading: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 5, marginBottom: 25 },
    grid: { 
        flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' 
    },
    card: { 
        width: '47%', backgroundColor: '#FFFFFF', padding: 20, 
        borderRadius: 20, alignItems: 'center', marginBottom: 15,
        elevation: 3, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5
    },
    statValue: { fontSize: 20, fontWeight: '800', color: '#1B5E20', marginTop: 10 },
    statLabel: { fontSize: 12, color: '#888', marginTop: 4, fontWeight: '600' },
    secureBadge: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        marginTop: 15, backgroundColor: '#E8F5E9', padding: 12, borderRadius: 12 
    },
    secureText: { fontSize: 14, fontWeight: '700', color: '#1B5E20' }
});

export default StatsSection;
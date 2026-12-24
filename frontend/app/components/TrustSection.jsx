import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TrustSection = () => {
    const trustFeatures = [
        {
            icon: 'shield-checkmark',
            title: '100% Secure Platform',
            desc: 'Your data is protected with bank-grade encryption.'
        },
        {
            icon: 'checkmark-done-circle',
            title: 'Verified Listings',
            desc: 'Every property is manually checked for authenticity.'
        },
        {
            icon: 'people',
            title: 'Reliable Community',
            desc: 'Join thousands of satisfied users who trust AGAZ.'
        },
        {
            icon: 'trending-up',
            title: 'Proven Success',
            desc: 'We have facilitated thousands of property deals.'
        }
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.mainHeading}>Why Trust AGAZ?</Text>
            <Text style={styles.subHeading}>Your gateway to a secure and seamless experience.</Text>

            <View style={styles.listContainer}>
                {trustFeatures.map((item, index) => (
                    <View key={index} style={styles.row}>
                        <View style={styles.iconBox}>
                            <Ionicons name={item.icon} size={24} color="#1B5E20" />
                        </View>
                        <View style={styles.textContainer}>
                            <Text style={styles.title}>{item.title}</Text>
                            <Text style={styles.desc}>{item.desc}</Text>
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { 
        padding: 25, 
        backgroundColor: '#F1F8E9', // Distinct section background
        marginVertical: 10,
        borderRadius: 20
    },
    mainHeading: { 
        fontSize: 24, fontWeight: '900', color: '#1B5E20', textAlign: 'center', marginBottom: 8 
    },
    subHeading: { 
        fontSize: 14, color: '#1B5E20', textAlign: 'center', marginBottom: 25, opacity: 0.7 
    },
    listContainer: {
        width: '100%'
    },
    row: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: '#FFFFFF', 
        padding: 15, 
        borderRadius: 15, 
        marginBottom: 12,
        // Subtle shadow to make it look professional
        elevation: 2,
        shadowColor: '#1B5E20',
        shadowOpacity: 0.05,
        shadowRadius: 5
    },
    iconBox: { 
        backgroundColor: '#E8F5E9', 
        padding: 10, 
        borderRadius: 12,
        marginRight: 15 
    },
    textContainer: { 
        flex: 1 
    },
    title: { 
        fontSize: 15, fontWeight: '800', color: '#1B5E20', marginBottom: 2 
    },
    desc: { 
        fontSize: 12, color: '#444', lineHeight: 16 
    }
});

export default TrustSection;
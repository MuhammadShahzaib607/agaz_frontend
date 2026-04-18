import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

const HeroSection = () => {
    const router = useRouter();

    return (
        <View style={styles.container}>
            {/* Small Premium Badge */}
            <View style={styles.badge}>
                <Text style={styles.badgeText}>Verified Properties</Text>
            </View>

            {/* Main Heading */}
            <Text style={styles.title}>Find Your Perfect <Text style={{color: '#1B5E20'}}>Dream Home</Text></Text>
            
            {/* Subtext */}
            <Text style={styles.subtitle}>
                Explore thousands of verified properties in the best locations. 
                Your journey to a new lifestyle starts here.
            </Text>

            {/* CTA Button */}
            <TouchableOpacity 
                style={styles.button} 
                onPress={() => router.push('/allProperties')}
                activeOpacity={0.8}
            >
                <Text style={styles.buttonText}>Explore All Properties</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 20,
        backgroundColor: '#FFFFFF',
        marginTop: 10,
    },
    badge: {
        backgroundColor: '#E8F5E9',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        alignSelf: 'flex-start',
        marginBottom: 12,
    },
    badgeText: {
        color: '#1B5E20',
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    title: {
        fontSize: 34,
        fontWeight: '900',
        color: '#1B5E20',
        lineHeight: 40,
        marginBottom: 15,
    },
    subtitle: {
        fontSize: 16,
        color: 'gray', 
        lineHeight: 24,
        marginBottom: 25,
    },
    button: {
        backgroundColor: '#1B5E20',
        paddingVertical: 18,
        borderRadius: 15,
        alignItems: 'center',
        shadowColor: '#1B5E20',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    }
});

export default HeroSection;
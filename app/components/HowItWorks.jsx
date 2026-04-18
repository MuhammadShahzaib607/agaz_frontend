import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const HowItWorks = () => {
    const steps = [
        { id: 1, title: 'Search Property', desc: 'Browse through thousands of verified listings in your desired area.' },
        { id: 2, title: 'Choose & Compare', desc: 'Compare prices, amenities, and locations to make the best choice.' },
        { id: 3, title: 'Connect & Close', desc: 'Directly contact sellers/agents and finalize your deal securely.' },
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>How It Works</Text>
            <Text style={styles.subHeading}>Simple 3 steps to find your dream property.</Text>

            <View style={styles.stepContainer}>
                {steps.map((step, index) => (
                    <View key={index} style={styles.stepRow}>
                        <View style={styles.numberBox}>
                            <Text style={styles.numberText}>{step.id}</Text>
                        </View>
                        <View style={styles.contentBox}>
                            <Text style={styles.stepTitle}>{step.title}</Text>
                            <Text style={styles.stepDesc}>{step.desc}</Text>
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { padding: 25, paddingBottom: 0, backgroundColor: '#FFFFFF' },
    heading: { fontSize: 24, fontWeight: '900', color: '#1B5E20', textAlign: 'center', marginBottom: 10 },
    subHeading: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 25 },
    stepRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
    numberBox: { 
        backgroundColor: '#E8F5E9', width: 40, height: 40, 
        borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        marginRight: 15, borderWidth: 1, borderColor: '#1B5E20'
    },
    numberText: { color: '#1B5E20', fontWeight: '900', fontSize: 18 },
    contentBox: { flex: 1 },
    stepTitle: { fontSize: 16, fontWeight: '800', color: '#1B5E20', marginBottom: 4 },
    stepDesc: { fontSize: 13, color: '#555', lineHeight: 18 }
});

export default HowItWorks;
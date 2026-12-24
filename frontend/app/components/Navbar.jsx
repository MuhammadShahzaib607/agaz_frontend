import React from 'react';
import { View, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const Navbar = ({ profilePic }) => {
    const router = useRouter();

    return (
        <View style={styles.navbar}>
            <Image 
                source={require('../../assets/images/logo.webp')} 
                style={styles.logo} 
                resizeMode="contain" 
            />

            <TouchableOpacity 
                style={styles.profileBtn} 
                onPress={() => router.push('/profile')}
                activeOpacity={0.7}
            >
                {profilePic ? (
                    <Image 
                        source={{ uri: profilePic }} 
                        style={styles.avatarImage} 
                    />
                ) : (
                    <Ionicons name="person-outline" size={24} color="#1B5E20" />
                )}
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    navbar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 30,
        paddingVertical: 15,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    logo: {
        width: 130,
        height: 40,
    },
    profileBtn: {
        backgroundColor: '#F1F8E9', 
        padding: 4, 
        borderRadius: 12, 
        justifyContent: 'center',
        alignItems: 'center',
        width: 42, 
        height: 42,
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 10, 
    }
});

export default Navbar;
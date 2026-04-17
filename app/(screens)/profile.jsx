import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, ScrollView, ActivityIndicator,
    Image, TouchableOpacity, Platform, StatusBar, Dimensions
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { BASE_URL } from '../utils/constants';
import { LinearGradient } from 'expo-linear-gradient';
import CaretRight from '@expo/vector-icons/AntDesign';


const { width } = Dimensions.get('window');

const ProfileScreen = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchUserData = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            if (!token) { router.replace('/login'); return; }

            const response = await axios.get(`${BASE_URL}/auth/get-me`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data.success) setUser(response.data.data);
        } catch (error) {
            console.error("Fetch Error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchUserData(); }, []);

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return `${date.getDate()} ${date.toLocaleString('default', { month: 'short' })}, ${date.getFullYear()}`;
    };

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#1B5E20" />
                <Text style={styles.loaderText}>Loading...</Text>
            </View>
        );
    }

    return (
        <View style={styles.mainContainer}>
            <StatusBar barStyle="dark-content" />

            {/* Custom Header Navigation */}
            <View style={styles.navBar}>
                <TouchableOpacity style={styles.navBtn} onPress={() => router.push("/")}>
                    <Ionicons name="arrow-back" size={24} color="#1B5E20" />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Profile</Text>
                <TouchableOpacity style={styles.navBtn} onPress={() => router.push('/editProfile')}>
                    <MaterialCommunityIcons name="pencil-box-outline" size={24} color="#1B5E20" />
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>

                {/* Profile Hero Section */}
                <View style={styles.heroSection}>
                    <LinearGradient
                        colors={['#E8F5E9', '#FFFFFF']}
                        style={styles.heroGradient}
                    />
                    <View style={styles.profileImageWrapper}>
                        {user?.profilePic ? (
                            <Image source={{ uri: user.profilePic }} style={styles.profileImage} />
                        ) : (
                            <View style={styles.initialsCircle}>
                                <Text style={styles.initialsText}>{user?.username?.charAt(0).toUpperCase()}</Text>
                            </View>
                        )}
                        <View style={styles.activeBadge} />
                    </View>
                    <Text style={styles.displayName}>{user?.username}</Text>
                    <View style={styles.roleTag}>
                        <Text style={styles.roleTagText}>{user?.role || 'Member'}</Text>
                    </View>
                </View>

                {/* Stats Row */}
                {/* <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                        <Text style={styles.statValue}>{user?.savedProp?.length || 0}</Text>
                        <Text style={styles.statLabel}>Favorites</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                        <Text style={styles.statValue}>Gold</Text>
                        <Text style={styles.statLabel}>Status</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                        <Text style={styles.statValue}>{new Date().getFullYear() - new Date(user?.createdAt).getFullYear() + 1}yr</Text>
                        <Text style={styles.statLabel}>Journey</Text>
                    </View>
                </View> */}

                {/* Info Sections */}
                <View style={styles.contentCard}>
                    <Text style={styles.cardHeader}>Personal Details</Text>

                    <DetailRow icon="envelope" label="Email Address" value={user?.email} />
                    <DetailRow icon="phone" label="Contact Number" value={user?.phone} />
                    <DetailRow icon="map-marker-alt" label="Primary Location" value={user?.city ? `${user.city}, ${user.country}` : null} />
                    <DetailRow icon="calendar-alt" label="Registered On" value={formatDate(user?.createdAt)} isLast />
                </View>

                <View style={styles.contentCard}>
                    <Text style={styles.cardHeader}>Professional Bio</Text>
                    <Text style={styles.bioText}>
                        {user?.description || "This user prefers to keep their story a mystery. No description provided yet."}
                    </Text>
                </View>

                {
                    user.role === "Buyer" ||
                    <>
                    <TouchableOpacity style={styles.contentCard} activeOpacity={0.7} onPress={() => router.push("/savedProperties")}>
                    <Text style={{ alignSelf: "center", color: "#2E7D32", fontWeight: 700, fontSize: 15 }}>Saved Properties <CaretRight name="caret-right" size={15} />
                    </Text>
                </TouchableOpacity>

                    <TouchableOpacity style={styles.contentCard} activeOpacity={0.7} onPress={() => router.push("/userProperties")}>
                    <Text style={{ alignSelf: "center", color: "#2E7D32", fontWeight: 700, fontSize: 15 }}>View Your Listenings <CaretRight name="caret-right" size={15} />
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.contentCard} activeOpacity={0.7} onPress={() => router.push("/listProperty")}>
                    <Text style={{ alignSelf: "center", color: "#2E7D32", fontWeight: 700, fontSize: 15 }}>List Your Property <CaretRight name="caret-right" size={15} />
                    </Text>
                </TouchableOpacity>
                    </>
                }

{
    user.isAdmin && 
    <TouchableOpacity style={styles.contentCard} activeOpacity={0.7} onPress={() => router.push("/adminProperties")}>
                    <Text style={{ alignSelf: "center", color: "#2E7D32", fontWeight: 700, fontSize: 15 }}>View All Properties <CaretRight name="caret-right" size={15} />
                    </Text>
                </TouchableOpacity>
}

                {/* Account Actions */}
                <TouchableOpacity
                    style={styles.logoutContainer}
                    onPress={async () => {
                        await AsyncStorage.clear();
                        router.replace('/login');
                    }}
                >
                    <LinearGradient
                        colors={['#FF5252', '#D32F2F']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.logoutGradient}
                    >
                        <Ionicons name="power" size={20} color="#FFF" />
                        <Text style={styles.logoutText}>Logout</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Glassmorphism safe area fix at bottom */}
            <View style={styles.bottomBlur} />
        </View>
    );
};

const DetailRow = ({ icon, label, value, isLast }) => (
    <View style={[styles.detailRow, !isLast && styles.rowBorder]}>
        <View style={styles.iconBackground}>
            <FontAwesome5 name={icon} size={16} color="#2E7D32" />
        </View>
        <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailValue}>{value || "Unspecified"}</Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#F8FAF8',
    },
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFF'
    },
    loaderText: {
        marginTop: 15,
        fontSize: 14,
        color: '#666',
        letterSpacing: 1
    },
    navBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight + 10,
        paddingHorizontal: 20,
        paddingBottom: 15,
        backgroundColor: '#F8FAF8',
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
        color: '#1B5E20',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    heroSection: {
        alignItems: 'center',
        paddingVertical: 30,
        marginHorizontal: 20,
        borderRadius: 30,
        overflow: 'hidden',
    },
    heroGradient: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.6,
    },
    profileImageWrapper: {
        position: 'relative',
        padding: 5,
        backgroundColor: '#FFF',
        borderRadius: 60,
        elevation: 10,
        shadowColor: '#2E7D32',
        shadowOpacity: 0.2,
        shadowRadius: 15,
    },
    profileImage: {
        width: 110,
        height: 110,
        borderRadius: 55,
    },
    initialsCircle: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#C8E6C9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    initialsText: {
        fontSize: 45,
        fontWeight: 'bold',
        color: '#1B5E20',
    },
    activeBadge: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        width: 25,
        height: 25,
        backgroundColor: '#4CAF50',
        borderRadius: 12.5,
        borderWidth: 4,
        borderColor: '#FFF',
    },
    displayName: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1B5E20',
        marginTop: 15,
    },
    roleTag: {
        backgroundColor: '#1B5E20',
        paddingHorizontal: 15,
        paddingVertical: 4,
        borderRadius: 10,
        marginTop: 8,
    },
    roleTagText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        marginHorizontal: 20,
        marginTop: -25,
        borderRadius: 20,
        paddingVertical: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1B5E20',
    },
    statLabel: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    statDivider: {
        width: 1,
        height: '80%',
        backgroundColor: '#F0F0F0',
        alignSelf: 'center',
    },
    contentCard: {
        backgroundColor: '#FFF',
        marginHorizontal: 20,
        marginTop: 20,
        borderRadius: 25,
        padding: 20,
        elevation: 3,
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 15,
    },
    cardHeader: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1B5E20',
        marginBottom: 15,
        letterSpacing: 0.5,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
    },
    rowBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#F8FAF8',
    },
    iconBackground: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: '#F1F8E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    detailLabel: {
        fontSize: 11,
        color: '#AAA',
        textTransform: 'uppercase',
    },
    detailValue: {
        fontSize: 15,
        color: '#333',
        fontWeight: '600',
        marginTop: 2,
    },
    bioText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 22,
        fontStyle: 'italic',
    },
    logoutContainer: {
        marginHorizontal: 20,
        marginTop: 30,
        borderRadius: 18,
        overflow: 'hidden',
        elevation: 8,
        shadowColor: '#FF5252',
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    logoutGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
    },
    logoutText: {
        color: '#FFF',
        fontWeight: '800',
        fontSize: 16,
        marginLeft: 10,
        letterSpacing: 1,
    },
    bottomBlur: {
        position: 'absolute',
        bottom: 0,
        height: 30,
        width: width,
        backgroundColor: '#F8FAF8',
        opacity: 0.9,
    }
});

export default ProfileScreen;
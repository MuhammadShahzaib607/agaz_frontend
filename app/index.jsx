import React, { useEffect, useState } from 'react';
import { 
    View, ScrollView, StyleSheet, StatusBar, Platform, SafeAreaView, ActivityIndicator, 
    TouchableOpacity,
    Text
} from 'react-native';
import { useRouter } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import Navbar from './components/Navbar';
import { BASE_URL } from './utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import SearchSection from './components/SearchSection';
import HeroSection from './components/HeroSection';
import PostPropertySection from './components/PostPropertySection';
import StatsSection from './components/StatsSection';
import TrustSection from './components/TrustSection';
import HowItWorks from './components/HowItWorks';
import Footer from './components/Footer';
import NoInternetScreen from './components/NoInternetScreen';

const Index = () => {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(false);
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
      if (state.isConnected) {
        fetchUserData();
      }
    });
    return () => unsubscribe();
  }, [refreshTrigger]);

  const fetchUserData = async () => {
    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      setIsConnected(false);
      setLoading(false);
      return;
    }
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

  useEffect(() => { fetchUserData(); }, [refreshTrigger]);

  const handleRetry = () => {
    setLoading(true);
    fetchUserData();
  };

  if (!isConnected) {
    return <NoInternetScreen onRetry={handleRetry} />;
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1B5E20" />
      </View>
    ); 
  }

  return (
    <>
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topOverlay} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Navbar profilePic={user.profilePic} />
        <HeroSection />
        <SearchSection savedSearch={user.savedSearch.reverse()} refreshTrigger={refreshTrigger} setRefreshTrigger={setRefreshTrigger} />
        <StatsSection />
        <PostPropertySection />
        <TrustSection />
        <HowItWorks />
        <Footer />
      </ScrollView>
    </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  topOverlay: { 
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, 
    height: Platform.OS === 'ios' ? 40 : (StatusBar.currentHeight || 20) + 5, 
    backgroundColor: 'white' 
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: Platform.OS === 'ios' ? 40 : (StatusBar.currentHeight || 20) + 5,
  },
});

export default Index;
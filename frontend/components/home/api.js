import AsyncStorage from '@react-native-async-storage/async-storage';

// Without a timeout a stalled request would leave a section loading forever.
const TIMEOUT_MS = 15000;

// Resolves to null when nobody is logged in.
export const getAuthConfig = async () => {
    const token = await AsyncStorage.getItem('userToken');
    if (!token) return null;
    return { headers: { Authorization: `Bearer ${token}` }, timeout: TIMEOUT_MS };
};

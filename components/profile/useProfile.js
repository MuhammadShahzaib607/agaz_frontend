import { useCallback, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api'; // Bearer token + 15 second timeout

// user is null until the first successful load, and is kept while refreshing.
export default function useProfile(onLoggedOut) {
    const [user, setUser] = useState(null);
    const [error, setError] = useState(false);
    const latest = useRef(0);

    const load = useCallback(async () => {
        const id = ++latest.current;
        setError(false);
        try {
            const config = await getAuthConfig();
            if (!config) return onLoggedOut();

            const response = await axios.get(`${BASE_URL}/auth/get-me`, config);
            if (id !== latest.current) return; // a newer load has started
            if (!response.data?.success || !response.data.data) throw new Error('Unexpected response');
            setUser(response.data.data);
        } catch (failure) {
            if (id !== latest.current) return;
            if (failure.response?.status === 401) {
                await AsyncStorage.removeItem('userToken');
                onLoggedOut();
                return;
            }
            console.warn('Profile failed:', failure.response?.status ?? failure.message);
            setError(true);
        }
    }, [onLoggedOut]);

    // Drops any request still in flight, so it cannot act after logout
    const cancel = useCallback(() => { latest.current += 1; }, []);

    return { user, error, load, cancel };
}

import { useCallback, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api'; // Bearer token + 15 second timeout

const PAGE_SIZE = 10;

const describe = (error) => {
    if (error.response) {
        const message = error.response.data?.message || 'The server returned an error';
        return `${message} (error ${error.response.status})`;
    }
    if (error.code === 'ECONNABORTED') return 'The server took too long to answer.';
    return 'Could not reach the server. Check your connection.';
};

// All of the user's listings. items is null until the first successful load.
export default function useMyListings(onLoggedOut) {
    const [items, setItems] = useState(null);
    const [error, setError] = useState(null);
    const [deletingIds, setDeletingIds] = useState([]);
    const latest = useRef(0);
    const deleted = useRef(new Set()); // so an older response cannot bring a listing back

    const handleAuthError = useCallback(async (failure) => {
        if (failure.response?.status !== 401) return false;
        await AsyncStorage.removeItem('userToken');
        onLoggedOut();
        return true;
    }, [onLoggedOut]);

    // Keeps the current list on screen while it loads every page.
    const load = useCallback(async () => {
        const id = ++latest.current;
        setError(null);
        try {
            const config = await getAuthConfig();
            if (!config) return onLoggedOut();

            const byId = new Map();
            let page = 1;
            let totalPages = 1;
            do {
                const response = await axios.get(`${BASE_URL}/property/userProperties`, {
                    ...config,
                    params: { page, limit: PAGE_SIZE },
                });
                if (id !== latest.current) return; // a newer load has started

                const data = response.data?.data;
                if (!Array.isArray(data?.properties)) throw new Error('Unexpected response');
                data.properties.filter(Boolean).forEach((property) => byId.set(property._id, property));
                totalPages = Number(data.totalPages) || 1;
                page += 1;
            } while (page <= totalPages);

            setItems([...byId.values()].filter((property) => !deleted.current.has(property._id)));
        } catch (failure) {
            if (id !== latest.current) return;
            if (await handleAuthError(failure)) return;
            console.warn('My listings failed:', failure.response?.status ?? failure.message);
            setError(describe(failure));
        }
    }, [onLoggedOut, handleAuthError]);

    // Resolves to an error message, or null when the listing was deleted.
    const remove = useCallback(async (propertyId) => {
        setDeletingIds((ids) => [...ids, propertyId]);
        try {
            const config = await getAuthConfig();
            if (!config) {
                onLoggedOut();
                return null;
            }
            const response = await axios.delete(`${BASE_URL}/property/delete-property`, {
                ...config,
                data: { propertyId },
            });
            if (response.data?.success === false) return response.data.message || 'Could not delete the property.';

            deleted.current.add(propertyId);
            setItems((current) => current && current.filter((property) => property._id !== propertyId));
            return null;
        } catch (failure) {
            if (await handleAuthError(failure)) return null;
            return describe(failure);
        } finally {
            setDeletingIds((ids) => ids.filter((id) => id !== propertyId));
        }
    }, [onLoggedOut, handleAuthError]);

    return { items, error, deletingIds, load, remove };
}

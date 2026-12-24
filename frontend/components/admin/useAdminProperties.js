import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api'; // Bearer token + 15 second timeout

const PAGE_SIZE = 100;
const ENDPOINTS = { isVerified: 'verify-property', isFeatured: 'feature-property' };

const describe = (error) => {
    if (error.response) {
        const message = error.response.data?.message || 'The server returned an error';
        return `${message} (error ${error.response.status})`;
    }
    if (error.code === 'ECONNABORTED') return 'The server took too long to answer.';
    return 'Could not reach the server. Check your connection.';
};

// Admin access, every listing, and the three moderation actions.
// items is null until all pages have loaded, so counts are never partial.
export default function useAdminProperties(onLoggedOut, onDenied) {
    const [allowed, setAllowed] = useState(false);
    const [items, setItems] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState([]); // "id:field" of running requests

    const busyKeys = useRef(new Set());
    const latest = useRef(0);
    // Changes and deletions a load that started earlier must not undo
    const overrides = useRef(new Map()); // "id:field" -> { id, field, value, settledAt }
    const deleted = useRef(new Set());

    const handleAuthError = useCallback(async (failure) => {
        if (failure.response?.status !== 401) return false;
        await AsyncStorage.removeItem('userToken');
        onLoggedOut();
        return true;
    }, [onLoggedOut]);

    const fetchAll = useCallback(async (config, id) => {
        const byId = new Map();
        let page = 1;
        let totalPages = 1;
        do {
            const response = await axios.get(`${BASE_URL}/property/admin/all`, {
                ...config,
                params: { page, limit: PAGE_SIZE },
            });
            if (id !== latest.current) return; // a newer load has started
            const data = response.data?.data;
            if (!response.data?.success || !Array.isArray(data?.properties)) throw new Error('Unexpected response');
            data.properties.filter(Boolean).forEach((property) => byId.set(property._id, property));
            totalPages = Number(data.totalPages) || 1;
            page += 1;
        } while (page <= totalPages);

        overrides.current.forEach((change, key) => {
            if (change.settledAt !== null && id > change.settledAt) {
                overrides.current.delete(key);
            } else if (byId.has(change.id)) {
                byId.set(change.id, { ...byId.get(change.id), [change.field]: change.value });
            }
        });
        deleted.current.forEach((propertyId) => byId.delete(propertyId));
        setItems([...byId.values()]);
    }, []);

    // Nothing is loaded until the server says this user is an admin
    const load = useCallback(async () => {
        const id = ++latest.current;
        setError(null);
        try {
            const config = await getAuthConfig();
            if (!config) return onLoggedOut();

            const me = await axios.get(`${BASE_URL}/auth/get-me`, config);
            if (id !== latest.current) return;
            if (!me.data?.success || !me.data.data) throw new Error('Unexpected response');
            if (me.data.data.isAdmin !== true) {
                setAllowed(false);
                setItems(null);
                onDenied();
                return;
            }
            setAllowed(true);
            await fetchAll(config, id);
        } catch (failure) {
            if (id !== latest.current) return;
            if (await handleAuthError(failure)) return;
            console.warn('Admin list failed:', failure.response?.status ?? failure.message);
            setError(describe(failure));
        }
    }, [fetchAll, handleAuthError, onLoggedOut, onDenied]);

    useEffect(() => { load(); }, [load]);

    const start = (key) => {
        if (busyKeys.current.has(key)) return false;
        busyKeys.current.add(key);
        setBusy([...busyKeys.current]);
        return true;
    };

    const finish = (key) => {
        busyKeys.current.delete(key);
        setBusy([...busyKeys.current]);
    };

    const patch = useCallback((id, field, value) => {
        setItems((current) => current && current.map((item) => (item._id === id ? { ...item, [field]: value } : item)));
    }, []);

    // Shows the new value at once and rolls it back if the server refuses.
    // Resolves to { ok } or { message }, or null when nothing was done.
    const setFlag = useCallback(async (id, field, value) => {
        const key = `${id}:${field}`;
        if (!start(key)) return null;
        overrides.current.set(key, { id, field, value, settledAt: null });
        patch(id, field, value);

        const rollBack = () => {
            overrides.current.delete(key);
            patch(id, field, !value);
        };

        try {
            const config = await getAuthConfig();
            if (!config) {
                rollBack();
                onLoggedOut();
                return null;
            }
            const response = await axios.put(
                `${BASE_URL}/property/${ENDPOINTS[field]}`,
                { propertyId: id, [field]: value },
                config
            );
            if (!response.data?.success) {
                rollBack();
                return { message: response.data?.message || 'The change was not saved.' };
            }
            overrides.current.set(key, { id, field, value, settledAt: latest.current });
            return { ok: true };
        } catch (failure) {
            rollBack();
            if (await handleAuthError(failure)) return null;
            return { message: describe(failure) };
        } finally {
            finish(key);
        }
    }, [patch, handleAuthError, onLoggedOut]);

    // The listing is removed only after the server confirms
    const remove = useCallback(async (id) => {
        const key = `${id}:delete`;
        if (!start(key)) return null;
        try {
            const config = await getAuthConfig();
            if (!config) {
                onLoggedOut();
                return null;
            }
            const response = await axios.delete(`${BASE_URL}/property/delete-property`, {
                ...config,
                data: { propertyId: id },
            });
            if (!response.data?.success) return { message: response.data?.message || 'Could not delete the property.' };

            deleted.current.add(id);
            setItems((current) => current && current.filter((item) => item._id !== id));
            return { ok: true };
        } catch (failure) {
            if (await handleAuthError(failure)) return null;
            return { message: describe(failure) };
        } finally {
            finish(key);
        }
    }, [handleAuthError, onLoggedOut]);

    // The admin list has no phone number, so it is read from the listing itself
    const getPhone = useCallback(async (id) => {
        try {
            const config = await getAuthConfig();
            if (!config) return null;
            const response = await axios.get(`${BASE_URL}/property/${id}`, config);
            return response.data?.data?.phone?.trim() || null;
        } catch (failure) {
            await handleAuthError(failure);
            return null;
        }
    }, [handleAuthError]);

    return { allowed, items, error, busy, load, setFlag, remove, getPhone };
}

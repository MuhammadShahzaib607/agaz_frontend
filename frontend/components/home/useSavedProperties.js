import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from './api';

// Favourite ids for the hearts. Toggling never reloads a property list.
export default function useSavedProperties() {
    const [savedIds, setSavedIds] = useState(() => new Set());
    // id -> wanted state, while its save/unsave request is still running
    const pending = useRef(new Map());

    const mark = useCallback((id, saved) => {
        setSavedIds((previous) => {
            const next = new Set(previous);
            if (saved) next.add(id);
            else next.delete(id);
            return next;
        });
    }, []);

    const loadSaved = useCallback(async () => {
        try {
            const config = await getAuthConfig();
            if (!config) return;
            const response = await axios.get(`${BASE_URL}/property/my-favorites`, config);
            if (!response.data.success) return;

            const ids = new Set(response.data.data.filter(Boolean).map((property) => property._id));
            pending.current.forEach((saved, id) => (saved ? ids.add(id) : ids.delete(id)));
            setSavedIds(ids);
        } catch (error) {
            console.warn('Saved properties failed:', error.message);
        }
    }, []);

    const toggleSaved = useCallback(async (id) => {
        if (pending.current.has(id)) return;

        const save = !savedIds.has(id);
        pending.current.set(id, save);
        mark(id, save);

        try {
            const config = await getAuthConfig();
            const response = await axios.put(
                `${BASE_URL}/property/${save ? 'save' : 'unsave'}`,
                { propertyId: id },
                config
            );
            if (response.data?.success === false) throw new Error(response.data.message);
        } catch (error) {
            console.warn('Save toggle failed:', error.message);
            mark(id, !save);
            Alert.alert('Could not update saved properties', 'Please check your connection and try again.');
        } finally {
            pending.current.delete(id);
        }
    }, [savedIds, mark]);

    return { savedIds, loadSaved, toggleSaved };
}

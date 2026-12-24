import { useEffect, useSyncExternalStore } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { createToggle, stamp } from '../sync/toggleSync';
import { getAuthConfig } from './api';

// Saved (bookmarked) properties, shared by every screen.

const saved = createToggle({
    errorTitle: 'Could not update saved properties',
    send: async (id, save, config) => {
        try {
            const response = await axios.put(
                `${BASE_URL}/property/${save ? 'save' : 'unsave'}`,
                { propertyId: id },
                config
            );
            if (response.data?.success === false) throw new Error(response.data.message);
        } catch (error) {
            // "Already in your saved list" or "not found in your saved list":
            // the server is already in the wanted state
            const status = error.response?.status;
            const done = (status === 400 || status === 404) && /saved list/i.test(error.response.data?.message);
            if (!done) throw error;
        }
    },
});

export const toggleSaved = saved.toggle;
export const restoreSaved = saved.restore;
export const useSavedMembers = saved.useMembers;
export const flushSaved = saved.flushAll;

// Records a favourites response. `since` is the stamp() taken before the request.
const applyFavourites = (properties, since) => {
    const ids = new Set(properties.filter(Boolean).map((property) => property._id));
    saved.entries().forEach(([id, record]) => {
        if (record.on && !ids.has(id)) saved.apply(id, since, { on: false });
    });
    ids.forEach((id) => saved.apply(id, since, { on: true }));
    saved.emit();
};

export const loadSaved = async () => {
    try {
        const config = await getAuthConfig();
        if (!config) return;
        const since = stamp();
        const response = await axios.get(`${BASE_URL}/property/my-favorites`, config);
        if (response.data.success) applyFavourites(response.data.data, since);
    } catch (error) {
        console.warn('Saved properties failed:', error.message);
    }
};

// For the Saved screen, which shows the response itself. Waiting taps are sent
// first, so the list already includes them. Errors are left to the caller.
export const fetchSavedList = async () => {
    await saved.settle();
    const config = await getAuthConfig();
    const since = stamp();
    const response = await axios.get(`${BASE_URL}/property/my-favorites`, config ?? undefined);
    if (response.data.success) applyFavourites(response.data.data, since);
    return response;
};

export const useIsSaved = (id) => {
    useEffect(() => () => saved.flush(id), [id]);
    return useSyncExternalStore(saved.subscribe, () => !!saved.get(id)?.on, () => false);
};

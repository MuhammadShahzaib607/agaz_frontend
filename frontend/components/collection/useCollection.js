import { useCallback, useRef, useState } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api';
import { fetchSavedList } from '../home/useSavedProperties';
import { isLiked, likedDelta, likedMembers, markLiked, settleLikes } from '../likes/likesStore';
import { logOut, stamp } from '../sync/toggleSync';

const PAGE_SIZE = 20;

// True when the failure was an expired login, which is then handled
const expired = (error) => {
    if (error.response?.status !== 401) return false;
    logOut();
    return true;
};

// status: loading | ready | error. failed: a refresh failed, the old list is kept.
export const useSavedList = () => {
    const [state, setState] = useState({ items: [], status: 'loading', failed: false });
    const latest = useRef(0);

    const load = useCallback(async () => {
        const request = ++latest.current;
        setState((previous) => ({ ...previous, status: previous.status === 'error' ? 'loading' : previous.status }));
        try {
            const response = await fetchSavedList();
            if (request !== latest.current) return;
            if (!response.data.success || !Array.isArray(response.data.data)) throw new Error('Unexpected response');
            // The server lists the oldest save first; new saves belong on top
            setState({ items: response.data.data.filter(Boolean).reverse(), status: 'ready', failed: false });
        } catch (error) {
            if (request !== latest.current || expired(error)) return;
            console.warn('Saved list failed:', error.response?.status ?? error.message);
            setState((previous) => (
                previous.status === 'ready' ? { ...previous, failed: true } : { ...previous, status: 'error' }
            ));
        }
    }, []);

    return { ...state, load };
};

const fetchLikedPage = async (page) => {
    await settleLikes(); // send waiting taps first, so the list includes them
    const config = await getAuthConfig();
    const since = stamp();
    const response = await axios.get(`${BASE_URL}/likes/mine`, { ...config, params: { page, limit: PAGE_SIZE } });
    const data = response.data?.data;
    if (!response.data?.success || !Array.isArray(data?.properties)) throw new Error('Unexpected response');
    const ids = data.properties.map((property) => property._id);
    markLiked(ids, since, page === 1 && data.total <= ids.length);
    return { ...data, since };
};

// total: every liked property on the server at `since`. more: idle | loading | error | done.
export const useLikedList = () => {
    const [state, setState] = useState({ items: [], total: 0, since: 0, status: 'loading', failed: false, more: 'idle' });
    const latest = useRef(0);
    const busy = useRef(false); // a next page is on its way

    // keep: returning to the screen, so pages already loaded stay where they are
    const load = useCallback(async ({ keep = false } = {}) => {
        const request = ++latest.current;
        busy.current = false;
        setState((previous) => ({ ...previous, status: previous.status === 'error' ? 'loading' : previous.status }));
        try {
            const data = await fetchLikedPage(1);
            if (request !== latest.current) return;
            setState((previous) => {
                let items = data.properties;
                if (keep && data.total > items.length) {
                    const fresh = new Set(items.map((item) => item._id));
                    items = [...items, ...previous.items.filter((item) => !fresh.has(item._id) && isLiked(item._id))];
                }
                return { items, total: data.total, since: data.since, status: 'ready', failed: false, more: 'idle' };
            });
        } catch (error) {
            if (request !== latest.current || expired(error)) return;
            console.warn('Liked list failed:', error.response?.status ?? error.message);
            setState((previous) => (
                previous.status === 'ready' ? { ...previous, failed: true, more: 'idle' } : { ...previous, status: 'error' }
            ));
        }
    }, []);

    const loadMore = useCallback(async () => {
        const shown = likedMembers(state.items).length;
        if (state.status !== 'ready' || busy.current || shown >= state.total + likedDelta(state.since)) return;

        const request = latest.current;
        busy.current = true;
        setState((previous) => ({ ...previous, more: 'loading' }));
        try {
            // Counted from what is shown, so taps never make a page skip items
            const data = await fetchLikedPage(Math.floor(shown / PAGE_SIZE) + 1);
            if (request !== latest.current) return;
            setState((previous) => {
                const seen = new Set(previous.items.map((item) => item._id));
                const items = [...previous.items, ...data.properties.filter((item) => !seen.has(item._id))];
                // A page that adds nothing stops the paging, so it can never ask in a loop
                return { ...previous, items, total: data.total, since: data.since, more: items.length > previous.items.length ? 'idle' : 'done' };
            });
        } catch (error) {
            if (request !== latest.current || expired(error)) return;
            setState((previous) => ({ ...previous, more: 'error' }));
        } finally {
            if (request === latest.current) busy.current = false;
        }
    }, [state]);

    return { ...state, load, loadMore };
};

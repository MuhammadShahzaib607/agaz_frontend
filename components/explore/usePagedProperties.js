import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuthConfig } from '../home/api';

const START = { items: [], total: null, page: 0, totalPages: 1, status: 'loading', more: 'idle', stale: false };

// `request(page, config)` resolves to { items, total, totalPages } and must be
// memoised: a new function is a new query, which starts again from page 1.
export default function usePagedProperties(request, onLoggedOut) {
    const [state, setState] = useState(START);
    const latest = useRef(0); // answers for an older query are ignored
    const busy = useRef(0); // id of the query that has a request running

    const fetchPage = useCallback(async (id, page) => {
        busy.current = id;
        try {
            const config = await getAuthConfig();
            if (!config) {
                onLoggedOut();
                return null;
            }
            const result = await request(page, config);
            return id === latest.current ? result : null;
        } catch (error) {
            if (id !== latest.current) return null;
            if (error.response?.status === 401) {
                await AsyncStorage.removeItem('userToken');
                onLoggedOut();
                return null;
            }
            console.warn('Explore request failed:', error.response?.status ?? error.message);
            throw error;
        } finally {
            if (busy.current === id) busy.current = 0;
        }
    }, [request, onLoggedOut]);

    // silent: keep the list on screen while loading (pull to refresh)
    const reload = useCallback(async ({ silent = false } = {}) => {
        const id = ++latest.current;
        setState((previous) => (silent ? { ...previous, stale: false, more: 'idle' } : START));
        try {
            const result = await fetchPage(id, 1);
            if (result) setState({ ...START, ...result, page: 1, status: 'ready' });
        } catch {
            setState((previous) => (
                silent && previous.items.length > 0
                    ? { ...previous, stale: true }
                    : { ...START, status: 'error' }
            ));
        }
    }, [fetchPage]);

    useEffect(() => { reload(); }, [reload]);

    const { page, totalPages, status, more } = state;

    const loadPage = useCallback(async () => {
        const id = latest.current;
        if (status !== 'ready' || page >= totalPages || busy.current === id) return;

        setState((previous) => ({ ...previous, more: 'loading' }));
        try {
            const result = await fetchPage(id, page + 1);
            if (!result) return;
            setState((previous) => {
                // New listings shift the pages, so the same one can come twice
                const seen = new Set(previous.items.map((item) => item._id));
                return {
                    ...previous,
                    items: [...previous.items, ...result.items.filter((item) => !seen.has(item._id))],
                    total: result.total,
                    totalPages: result.totalPages,
                    page: page + 1,
                    more: 'idle',
                };
            });
        } catch {
            setState((previous) => ({ ...previous, more: 'error' }));
        }
    }, [fetchPage, page, totalPages, status]);

    // Reaching the end again does not retry a failed page; the Retry button does
    const loadMore = useCallback(() => {
        if (more === 'idle') loadPage();
    }, [more, loadPage]);

    return { ...state, reload, loadMore, retryMore: loadPage };
}

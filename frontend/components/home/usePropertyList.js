import { useCallback, useEffect, useRef, useState } from 'react';
import { getAuthConfig } from './api';

// Loads one list of properties. `request(config)` must resolve to an array and be
// memoised: a new function means a new query. Pass null to leave the list idle.
export default function usePropertyList(request) {
    const [state, setState] = useState({ items: [], status: 'loading' });
    const latest = useRef(0);

    // silent: keep what is on screen while loading (pull to refresh, tab focus).
    const reload = useCallback(async ({ silent = false } = {}) => {
        const id = ++latest.current;
        if (!request) return;
        if (!silent) setState({ items: [], status: 'loading' });

        try {
            const config = await getAuthConfig();
            if (!config) return;
            const items = await request(config);
            if (id === latest.current) setState({ items, status: 'ready' });
        } catch (error) {
            console.warn('Property list failed:', error.message);
            if (id !== latest.current) return;
            setState((previous) => (
                silent && previous.items.length > 0
                    ? { items: previous.items, status: 'ready' }
                    : { items: [], status: 'error' }
            ));
        }
    }, [request]);

    useEffect(() => { reload(); }, [reload]);

    return { ...state, reload };
}

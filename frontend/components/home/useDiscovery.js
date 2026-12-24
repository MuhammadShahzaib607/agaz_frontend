import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from './api';
import { citiesFrom } from './cities';
import { clearRecent, readRecent, removeRecent } from './recentlyViewed';

const CATALOGUE_LIMIT = 500;
const EMPTY = { count: 0, cities: [], complete: false };

// What Home shows below its main lists: the cities in the catalogue and the
// recently viewed properties. `ready`: the main content is on screen.
// A failure here only leaves its own section as it was, or hidden.
export default function useDiscovery(ready) {
    const [catalogue, setCatalogue] = useState(EMPTY);
    const [recent, setRecent] = useState([]);
    const latest = useRef(0);
    const started = useRef(false);

    const reload = useCallback(async () => {
        const id = ++latest.current;
        const stored = await readRecent();
        if (id !== latest.current) return;
        setRecent(stored);

        let config;
        let ids = new Set();
        try {
            config = await getAuthConfig();
            if (!config) return;
            const response = await axios.get(`${BASE_URL}/property/all`, { ...config, params: { page: 1, limit: CATALOGUE_LIMIT } });
            const data = response.data.data;
            const properties = data.properties.filter(Boolean);
            if (id !== latest.current) return;
            ids = new Set(properties.map((property) => property._id));
            setCatalogue({
                count: properties.length,
                cities: citiesFrom(properties),
                complete: data.totalProperties <= properties.length,
            });
        } catch (error) {
            console.warn('Catalogue failed:', error.message);
        }
        if (!config) return;

        // The catalogue lists verified properties only, so ask about each of the others
        const gone = [];
        await Promise.all(stored.filter((item) => !ids.has(item._id)).map((item) => (
            axios.get(`${BASE_URL}/property/${item._id}`, config).catch((error) => {
                if (error.response?.status === 404) gone.push(item._id);
            })
        )));
        if (gone.length === 0) return;
        await removeRecent(gone);
        const left = await readRecent();
        if (id === latest.current) setRecent(left);
    }, []);

    useEffect(() => {
        if (!ready || started.current) return;
        started.current = true;
        reload();
    }, [ready, reload]);

    const clear = useCallback(() => {
        latest.current += 1; // a load under way must not bring them back
        setRecent([]);
        clearRecent();
    }, []);

    return { ...catalogue, recent, reload, clear };
}

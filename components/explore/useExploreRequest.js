import { useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { toParams } from './filters';

const PAGE_SIZE = 10;
const MATCH_PAGE_SIZE = 100;

const getAll = async (config, params) => {
    const response = await axios.get(`${BASE_URL}/property/all`, { ...config, params });
    const data = response.data?.data;
    if (!Array.isArray(data?.properties)) throw new Error('Unexpected response');
    return {
        items: data.properties.filter(Boolean),
        total: Number.isFinite(data.totalProperties) ? data.totalProperties : null,
        totalPages: Number(data.totalPages) || 1,
    };
};

// Builds the page loader for the list: the filtered catalogue, or search results.
export default function useExploreRequest(filters, search) {
    // Keeps the search answer while only the filters change, so the search is
    // not sent (and saved to the search history) again.
    const cache = useRef(null);
    const key = JSON.stringify(toParams(filters));

    const request = useMemo(() => {
        const params = JSON.parse(key);

        if (!search) {
            return (page, config) => getAll(config, { ...params, page, limit: PAGE_SIZE });
        }

        return async (page, config) => {
            if (cache.current?.search !== search) {
                const response = await axios.post(`${BASE_URL}/property/search-properties`, { search }, config);
                const data = response.data?.data;
                if (!Array.isArray(data)) throw new Error('Unexpected search response');
                cache.current = { search, items: data.filter(Boolean) };
            }
            let items = cache.current.items;

            // Search results carry no purpose, type, price or amenities, so
            // filters are applied by keeping the results /property/all also returns.
            if (Object.keys(params).length > 0) {
                const matches = new Map();
                let next = 1;
                let totalPages = 1;
                do {
                    const result = await getAll(config, { ...params, page: next, limit: MATCH_PAGE_SIZE });
                    result.items.forEach((item) => matches.set(item._id, item));
                    totalPages = result.totalPages;
                    next += 1;
                } while (next <= totalPages);
                items = items.filter((item) => matches.has(item._id)).map((item) => matches.get(item._id));
            }

            return { items, total: items.length, totalPages: 1 };
        };
    }, [key, search]);

    const forgetSearch = useCallback(() => { cache.current = null; }, []);

    return { request, forgetSearch };
}

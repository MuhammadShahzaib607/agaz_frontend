import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../app/utils/constants';
import { getAuthConfig } from '../home/api';
import { createToggle, stamp } from '../sync/toggleSync';

// Likes and views shared by every screen. count is missing when the likes API
// could not be reached.

const BATCH_SIZE = 50; // the server's limit per summary request
const OBJECT_ID = /^[a-f0-9]{24}$/i;

const likes = createToggle({
    errorTitle: 'Could not update like',
    send: async (id, liked, config) => {
        const url = `${BASE_URL}/likes/${id}`;
        const response = liked ? await axios.put(url, {}, config) : await axios.delete(url, config);
        if (!response.data?.success || !response.data.data) throw new Error('Unexpected like response');
        return { count: response.data.data.likes };
    },
});

export const toggleLike = likes.toggle;
export const restoreLike = likes.restore;
export const settleLikes = likes.settle;
export const flushLikes = likes.flushAll;
export const isLiked = likes.isMember;
export const useLikedMembers = likes.useMembers;
export const likedMembers = likes.members;
export const likedDelta = likes.delta;

// Records properties that a list request returned as liked. `since` is the
// stamp() taken before that request.
// complete: these are all of them, so anything else recorded as liked is not.
export const markLiked = (ids, since, complete) => {
    if (complete) {
        const listed = new Set(ids);
        likes.entries().forEach(([id, record]) => {
            if (record.on && !listed.has(id)) likes.apply(id, since, { on: false, count: record.count });
        });
    }
    ids.forEach((id) => likes.apply(id, since, { on: true, count: likes.get(id)?.count }));
    likes.emit();
};

const loadBatch = async (ids) => {
    const since = stamp();
    let data = null;

    try {
        const config = await getAuthConfig();
        if (!config) return;
        const response = await axios.post(`${BASE_URL}/likes/summary`, { propertyIds: ids }, config);
        if (!response.data?.success || !response.data.data) throw new Error('Unexpected summary response');
        data = response.data.data;
    } catch (error) {
        console.warn('Like summary failed:', error.response?.status ?? error.message);
    }

    ids.forEach((id) => {
        const item = data?.[id];
        // No answer for this id: drop the count, cards fall back to the property's own views
        likes.apply(id, since, { on: item?.liked, count: item?.likes, views: item?.views });
    });
    likes.emit();
};

// flushOnUnmount: off where cards come and go with each tap
export const useLike = (id, flushOnUnmount = true) => {
    const record = useSyncExternalStore(likes.subscribe, () => likes.get(id), () => undefined);
    const toggle = useCallback((property) => likes.toggle(id, property), [id]);
    // A card leaving the screen sends its waiting tap at once
    useEffect(() => () => { if (flushOnUnmount) likes.flush(id); }, [id, flushOnUnmount]);

    const count = record?.count === undefined
        ? undefined
        : Math.max(0, record.count + record.on - record.confirmed);
    return { likes: count, liked: !!record?.on, views: record?.views, toggle };
};

// Call once per list with its loaded properties. Only objects not seen before are
// requested, so a new page costs one request and a reload refreshes the numbers.
export const useLikeSummary = (properties) => {
    const requested = useRef(new WeakSet());

    useEffect(() => {
        const fresh = (properties ?? []).filter((property) => property && !requested.current.has(property));
        if (fresh.length === 0) return;
        fresh.forEach((property) => requested.current.add(property));

        const ids = [...new Set(fresh.map((property) => property._id).filter((id) => OBJECT_ID.test(id)))];
        for (let start = 0; start < ids.length; start += BATCH_SIZE) {
            loadBatch(ids.slice(start, start + BATCH_SIZE));
        }
    }, [properties]);
};

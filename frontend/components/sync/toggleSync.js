import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { RECENT_KEY } from '../home/recentlyViewed';

// Instant on/off buttons (like, save): the screen changes on the tap, the server
// is told afterwards. Each property has the state the user wants (`on`) and the
// last state the server confirmed (`confirmed`). The store also keeps the property
// itself and when it was switched on, so lists can be built from it at once.

const SEND_DELAY_MS = 300; // fast taps become one request
const TIMEOUT_MS = 15000;
const ALERT_GAP_MS = 3000; // several failures at once give one message

const actions = [];
let session = 0; // answers that started before a logout are ignored
let token = null;
let clock = 0;
let lastAlert = 0;

// Take one before a load, and hand it to apply() with the answer
export const stamp = () => ++clock;

const getConfig = async () => {
    if (!token) {
        const started = session;
        const stored = await AsyncStorage.getItem('userToken');
        if (started === session) token = stored;
    }
    return token ? { headers: { Authorization: `Bearer ${token}` }, timeout: TIMEOUT_MS } : null;
};

// Call on every logout and login: forgets the token, the states and the timers
export const clearSession = () => {
    session += 1;
    token = null;
    actions.forEach((action) => action.clear());
    AsyncStorage.removeItem(RECENT_KEY);
};

export const logOut = async () => {
    clearSession();
    await AsyncStorage.removeItem('userToken');
    if (router.canDismiss()) router.dismissAll();
    router.replace('/login');
};

const showFailure = (title) => {
    const now = Date.now();
    if (now - lastAlert < ALERT_GAP_MS) return;
    lastAlert = now;
    Alert.alert(title, 'Please check your connection and try again.');
};

const EMPTY = { on: false, confirmed: false };

// Of two copies of a property, the one with more fields
const richer = (current, next) => (
    next && (!current || Object.keys(next).length >= Object.keys(current).length) ? next : current
);

// `send(id, on, config)` makes the request and may resolve to { count }
export const createToggle = ({ send, errorTitle }) => {
    // id -> { on, confirmed, count, views, known, added, item }, replaced on change
    const records = new Map();
    let flips = []; // { at, by }: every on/off made here, to keep totals right
    const jobs = new Map(); // id -> { timer, request, touched }
    const listeners = new Set();

    const emit = () => listeners.forEach((listener) => listener());

    const job = (id) => {
        if (!jobs.has(id)) jobs.set(id, { timer: null, request: null, touched: 0 });
        return jobs.get(id);
    };

    const change = (id, values) => records.set(id, { ...EMPTY, ...records.get(id), ...values });

    const flipped = (on) => flips.push({ at: stamp(), by: on ? 1 : -1 });

    const run = async (id, current) => {
        const started = session;
        const target = records.get(id).on;
        try {
            const config = await getConfig();
            if (started !== session) return;
            if (!config) return await logOut();

            const data = await send(id, target, config);
            if (started !== session) return;

            current.touched = stamp();
            const record = records.get(id);
            // The server's count is only used when no newer tap is waiting
            let count = record.count;
            if (record.on === target && data?.count !== undefined) count = data.count;
            else if (count !== undefined) count = Math.max(0, count + target - record.confirmed);
            change(id, { confirmed: target, count });
            emit();
        } catch (error) {
            if (started !== session) return;
            if (error.response?.status === 401) return await logOut();

            console.warn(`${errorTitle} (toggle failed):`, error.response?.status ?? error.message);
            current.touched = stamp();
            clearTimeout(current.timer);
            current.timer = null;
            const record = records.get(id);
            if (record.on !== record.confirmed) {
                change(id, { on: record.confirmed });
                flipped(record.confirmed);
                emit();
                showFailure(errorTitle);
            }
        } finally {
            if (started === session) {
                current.request = null;
                // Taps made during the request: one more, only if still different
                if (!current.timer) flush(id);
            }
        }
    };

    // Sends the waiting change now. Only one request per property runs at a time.
    const flush = (id) => {
        const current = jobs.get(id);
        if (!current) return;
        clearTimeout(current.timer);
        current.timer = null;
        const record = records.get(id);
        if (current.request || record.on === record.confirmed) return;
        current.request = run(id, current);
    };

    // item: the property on screen. keepPlace: an Undo, which must not move it to the top.
    const toggle = (id, item, keepPlace) => {
        const current = job(id);
        current.touched = stamp();
        const record = records.get(id);
        const on = !record?.on;
        const values = { on, known: true, item: richer(record?.item, item) ?? { _id: id } };
        if (on && !keepPlace) values.added = stamp();
        change(id, values);
        flipped(on);
        emit();
        clearTimeout(current.timer);
        current.timer = setTimeout(() => flush(id), SEND_DELAY_MS);
    };

    // A loaded state. It never replaces a tap or an answer newer than the load.
    // `on` and `count` are left out when the load does not know them.
    const apply = (id, since, { on, count, views }) => {
        const current = jobs.get(id);
        const record = records.get(id) ?? EMPTY;
        const outdated = !!current && (
            current.touched > since || !!current.timer || !!current.request || record.on !== record.confirmed
        );
        const values = {};
        if (views !== undefined) values.views = views;
        if (!outdated) {
            values.count = count;
            if (on !== undefined) Object.assign(values, { on, confirmed: on, known: true });
        }
        change(id, values);
    };

    const flushAll = () => [...jobs.keys()].forEach(flush);

    // Resolves once everything tapped so far has reached the server
    const settle = async () => {
        flushAll();
        let running = [...jobs.values()].map((current) => current.request).filter(Boolean);
        while (running.length > 0) {
            await Promise.all(running);
            running = [...jobs.values()].map((current) => current.request).filter(Boolean);
        }
    };

    const clear = () => {
        jobs.forEach((current) => clearTimeout(current.timer));
        jobs.clear();
        records.clear();
        flips = [];
        emit();
    };

    // The ids switched on here, newest first
    const addedIds = () => [...records.entries()]
        .filter(([, record]) => record.on && record.added)
        .sort(([, a], [, b]) => b.added - a.added)
        .map(([id]) => id);

    // False only when the store knows it is off
    const isMember = (id) => !records.get(id)?.known || records.get(id).on;

    // "added ids|hidden ids": changes only when a list built on `base` changes
    const signature = (base) => `${addedIds().join()}|${base.filter((item) => !isMember(item._id)).map((item) => item._id).join()}`;

    const build = (base, key) => {
        const [added, hidden] = key.split('|').map((part) => part.split(',').filter(Boolean));
        const loaded = new Map(base.map((item) => [item._id, item]));
        const skip = new Set([...added, ...hidden]);
        return [
            ...added.map((id) => loaded.get(id) ?? records.get(id)?.item ?? { _id: id }),
            ...base.filter((item) => !skip.has(item._id)),
        ];
    };

    const subscribe = (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    };

    // The list to show: what was switched on here first, then the server's list
    // without what was switched off
    const useMembers = (base) => {
        const key = useSyncExternalStore(subscribe, useCallback(() => signature(base), [base]), () => '|');
        return useMemo(() => build(base, key), [base, key]);
    };

    const action = {
        useMembers, isMember, subscribe,
        members: (base) => build(base, signature(base)),
        restore: (id) => { if (!records.get(id)?.on) toggle(id, undefined, true); },
        // How much the number switched on changed after `since`
        delta: (since) => flips.reduce((sum, flip) => (flip.at > since ? sum + flip.by : sum), 0),
        toggle, flush, flushAll, settle, apply, clear, emit,
        get: (id) => records.get(id),
        entries: () => [...records.entries()],
    };
    actions.push(action);
    return action;
};

AppState.addEventListener('change', (state) => {
    if (state !== 'active') actions.forEach((action) => action.flushAll());
});

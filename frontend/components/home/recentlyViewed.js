import AsyncStorage from '@react-native-async-storage/async-storage';

// The last properties opened, newest first, kept on this device only
export const RECENT_KEY = 'recentlyViewed';
const MAX = 10;

let queue = Promise.resolve(); // one change at a time, so none is lost

export const readRecent = async () => {
    await queue;
    try {
        const list = JSON.parse(await AsyncStorage.getItem(RECENT_KEY));
        return Array.isArray(list) ? list.filter((item) => item?._id) : [];
    } catch {
        return [];
    }
};

const change = (update) => {
    queue = queue.then(async () => {
        try {
            const list = JSON.parse(await AsyncStorage.getItem(RECENT_KEY)) ?? [];
            await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(update(list)));
        } catch (error) {
            console.warn('Recently viewed not updated:', error.message);
        }
    });
    return queue;
};

export const addRecent = ({ _id, title, price, city, images }) => change((list) => [
    { _id, title, price, city, image: images?.[0] },
    ...list.filter((item) => item._id !== _id),
].slice(0, MAX));

export const removeRecent = (ids) => change((list) => list.filter((item) => !ids.includes(item._id)));

export const clearRecent = () => change(() => []);

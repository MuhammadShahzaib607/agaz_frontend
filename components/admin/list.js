export const FILTERS = [
    { key: 'review', label: 'Needs Review', matches: (item) => item.isVerified !== true, empty: 'All caught up. No listings waiting for review.' },
    { key: 'all', label: 'All', matches: () => true, empty: 'No properties yet' },
    { key: 'verified', label: 'Verified', matches: (item) => item.isVerified === true, empty: 'No verified properties' },
    { key: 'featured', label: 'Featured', matches: (item) => item.isFeatured === true, empty: 'No featured properties' },
];

const time = (item) => Date.parse(item.createdAt) || 0;
const price = (item) => Number(item.price) || 0;
const views = (item) => Number(item.totalViews) || 0;

export const SORTS = [
    { key: 'newest', label: 'Newest', compare: (a, b) => time(b) - time(a) },
    { key: 'oldest', label: 'Oldest', compare: (a, b) => time(a) - time(b) },
    { key: 'views', label: 'Most viewed', compare: (a, b) => views(b) - views(a) },
    { key: 'priceHigh', label: 'Price high to low', compare: (a, b) => price(b) - price(a) },
    { key: 'priceLow', label: 'Price low to high', compare: (a, b) => price(a) - price(b) },
];

export const matchesSearch = (item, query) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return [item.title, item.city, item.address, item.createdBy?.username]
        .some((value) => String(value ?? '').toLowerCase().includes(term));
};

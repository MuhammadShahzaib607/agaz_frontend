import { formatPrice } from '../home/formatPrice';
import { COUNTRIES } from '../profile/locations';

// Every filter here is read by GET /property/all on the server.
export const EMPTY_FILTERS = {
    purpose: '', propertyType: '',
    minPrice: '', maxPrice: '',
    minArea: '', maxArea: '', sizePostfix: '',
    bedrooms: '', bathrooms: '',
    city: '', country: '',
    electricity: false, gas: false, water: false,
    cctv: false, guard: false, gatedCommunity: false,
    swimmingPool: false, gym: false, garden: false, kidsPlayArea: false,
};

export const AMENITIES = [
    { key: 'electricity', label: 'Electricity', icon: 'flash-outline' },
    { key: 'gas', label: 'Gas', icon: 'fire' },
    { key: 'water', label: 'Water', icon: 'water-outline' },
    { key: 'cctv', label: 'CCTV', icon: 'cctv' },
    { key: 'guard', label: 'Guard', icon: 'shield-account-outline' },
    { key: 'gatedCommunity', label: 'Gated Community', icon: 'gate' },
    { key: 'swimmingPool', label: 'Pool', icon: 'pool' },
    { key: 'gym', label: 'Gym', icon: 'dumbbell' },
    { key: 'garden', label: 'Garden', icon: 'flower-outline' },
    { key: 'kidsPlayArea', label: 'Kids Area', icon: 'baby-face-outline' },
];

export const UNITS = ['Marla', 'Kanal', 'Sq. Ft.', 'Sq. Yd.'];

// The server compares these exactly, so there is no "5+"
export const ROOM_COUNTS = ['1', '2', '3', '4', '5'];

// Query parameters for GET /property/all, leaving out everything unset
export const toParams = (filters) => {
    const params = {};
    Object.entries(filters).forEach(([key, value]) => {
        const text = typeof value === 'string' ? value.trim() : value;
        if (text) params[key] = String(text);
    });
    // The server treats city as a regular expression
    if (params.city) params.city = params.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // and matches country exactly, including capitals
    if (params.country) {
        const known = COUNTRIES.find((name) => name.toLowerCase() === params.country.toLowerCase());
        params.country = known ?? params.country;
    }
    return params;
};

const range = (min, max, format) => {
    if (min && max) return `${format(min)} - ${format(max)}`;
    return min ? `From ${format(min)}` : `Up to ${format(max)}`;
};

// One removable chip per filter set in the sheet. `clear` is what removing it resets.
export const activeChips = (filters) => {
    const chips = [];
    const add = (key, label, clear) => chips.push({ key, label, clear });

    if (filters.minPrice || filters.maxPrice) {
        add('price', range(filters.minPrice, filters.maxPrice, formatPrice), { minPrice: '', maxPrice: '' });
    }
    if (filters.minArea || filters.maxArea) {
        add('area', `Area: ${range(filters.minArea, filters.maxArea, String)}`, { minArea: '', maxArea: '' });
    }
    if (filters.sizePostfix) add('unit', filters.sizePostfix, { sizePostfix: '' });
    if (filters.bedrooms) add('bedrooms', `${filters.bedrooms} Beds`, { bedrooms: '' });
    if (filters.bathrooms) add('bathrooms', `${filters.bathrooms} Baths`, { bathrooms: '' });
    if (filters.city.trim()) add('city', filters.city.trim(), { city: '' });
    if (filters.country.trim()) add('country', filters.country.trim(), { country: '' });
    AMENITIES.forEach(({ key, label }) => {
        if (filters[key]) add(key, label, { [key]: false });
    });

    return chips;
};

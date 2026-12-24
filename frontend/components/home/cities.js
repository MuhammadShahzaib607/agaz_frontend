const MAX_CITIES = 8;

const titleCase = (text) => text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));

// The cities that have listings, most first. "karachi", "Karachi " and "KARACHI" are one.
// Explore's city filter matches any city containing the text, so the count does too.
export const citiesFrom = (properties) => {
    const stored = properties.map((property) => String(property.city ?? '').trim().toLowerCase());
    const names = [...new Set(stored)].filter((name) => name && name !== 'n/a');

    return names
        .map((name) => ({ name: titleCase(name), count: stored.filter((city) => city.includes(name)).length }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, MAX_CITIES);
};

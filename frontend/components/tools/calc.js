// Pure maths for the area converter and the loan calculator

export const AREA_UNITS = ['Marla', 'Kanal', 'Sq. Ft.', 'Sq. Yd. / Gaz'];
export const MARLA_SIZES = [225, 272.25];

const sqFtPer = (marla) => ({
    Marla: marla,
    Kanal: 20 * marla,
    'Sq. Ft.': 1,
    'Sq. Yd. / Gaz': 9,
});

// Typed text to a number: commas allowed, NaN for anything else
export const toNumber = (text) => {
    const clean = String(text).replace(/,/g, '').trim();
    return /^(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : NaN;
};

export const convertArea = (value, from, marla) => {
    const size = sqFtPer(marla);
    return AREA_UNITS.filter((unit) => unit !== from).map((unit) => ({ unit, value: (value * size[from]) / size[unit] }));
};

export const withCommas = (value, decimals = 0) => {
    const [whole, fraction] = value.toFixed(decimals).split('.');
    const trimmed = fraction?.replace(/0+$/, '');
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (trimmed ? `.${trimmed}` : '');
};

const MAX_PRICE = 1e12;
const MAX_YEARS = 50;

// Takes the typed texts. Returns { errors } for the fields that are wrong, and
// { result } once everything is filled in and right. Empty fields are not errors.
export const loan = ({ price, down, downIsPercent, rate, years }) => {
    const errors = {};
    const read = (text) => (String(text).trim() ? toNumber(text) : null);
    const p = read(price);
    const d = read(down) ?? 0;
    const r = read(rate);
    const y = read(years);

    if (p !== null && !(p > 0 && p <= MAX_PRICE)) errors.price = 'Enter a price above 0.';
    if (Number.isNaN(d)) errors.down = 'Enter a number.';
    else if (downIsPercent && d >= 100) errors.down = 'Must be less than 100%.';
    else if (!downIsPercent && p > 0 && d >= p) errors.down = 'Must be less than the price.';
    if (r !== null && !(r >= 0 && r <= 100)) errors.rate = 'Enter a rate from 0 to 100.';
    if (y !== null && !(y > 0 && y <= MAX_YEARS && Math.round(y * 12) >= 1)) errors.years = `Enter up to ${MAX_YEARS} years.`;

    if (Object.keys(errors).length > 0 || p === null || r === null || y === null) return { errors, result: null };

    const amount = p - (downIsPercent ? (p * d) / 100 : d);
    const months = Math.round(y * 12);
    const monthly = r / 1200;
    const instalment = monthly === 0 ? amount / months : (amount * monthly) / (1 - (1 + monthly) ** -months);
    const total = instalment * months;

    return { errors, result: { instalment, amount, markup: Math.max(0, total - amount), total, months } };
};

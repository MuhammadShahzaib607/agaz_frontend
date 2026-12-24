const LAKH = 100000;
const CRORE = 10000000;

const short = (value) => Number(value.toFixed(2));

// 45000 -> "PKR 45,000", 9000000 -> "PKR 90 Lakh", 12500000 -> "PKR 1.25 Crore"
export const formatPrice = (price) => {
    const value = typeof price === 'string' ? Number(price.replace(/,/g, '')) : price;

    if (!Number.isFinite(value) || value <= 0) return 'Price on request';

    // 99,99,999 would round to "100 Lakh", so it is shown as crore instead.
    if (value >= CRORE || short(value / LAKH) >= 100) return `PKR ${short(value / CRORE)} Crore`;
    if (value >= LAKH) return `PKR ${short(value / LAKH)} Lakh`;

    return `PKR ${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};

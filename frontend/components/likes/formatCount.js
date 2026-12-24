const oneDecimal = (value) => String(Math.round(value * 10) / 10);

// 950, 1.2K, 3.4M
export const formatCount = (value) => {
    const count = Number(value) || 0;
    if (count < 1000) return String(count);
    // From 999,950 the thousands would round up to "1000K"
    if (count < 999950) return `${oneDecimal(count / 1000)}K`;
    return `${oneDecimal(count / 1000000)}M`;
};

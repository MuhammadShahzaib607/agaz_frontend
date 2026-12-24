import Property from "../models/Property.js"
import { sendRes } from "../utils/responseHanlder.js"

// The five types the app allows. Plot is back.
const WEB_TYPES = ["House", "Apartment", "Plot", "Commercial", "Office"]
const PURPOSES = ["For Sale", "For Rent"]
const SIZE_POSTFIXES = ["Marla", "Kanal", "Sq. Ft.", "Sq. Yd."]
const LIMITS = { price: 1000000000000, area: 100000000, count: 30 }
const DEFAULT_LIMIT = 6
// Whitelist only. Anything else keeps the original newest-first order.
const SORTS = {
    newest: { _id: -1 },
    price_asc: { price: 1, _id: -1 },
    price_desc: { price: -1, _id: -1 },
}
const CACHE = "public, s-maxage=60, stale-while-revalidate=300"

// Same mapping as GET /property/all in controllers/propertyControllers.js.
const AMENITY_PATHS = {
    electricity: "utilities.electricity",
    gas: "utilities.gas",
    water: "utilities.water",
    guard: "security.guard",
    cctv: "security.cctv",
    gatedCommunity: "security.gatedCommunity",
    swimmingPool: "extraFeatures.swimmingPool",
    gym: "extraFeatures.gym",
    garden: "extraFeatures.garden",
    kidsPlayArea: "extraFeatures.kidsPlayArea",
}

// Anchored, escaped: a hostile city such as .*[( matches nothing.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const readText = (value, maxLength) => {
    if (typeof value !== "string") return ""
    const text = value.trim()
    if (!text || text.length > maxLength) return ""
    return text
}

// Invalid values are ignored, never a 400.
const readInt = (value, min, max) => {
    if (typeof value !== "string" || !value.trim()) return null
    const number = Number(value)
    if (!Number.isInteger(number) || number < min || number > max) return null
    return number
}

const readNumber = (value, max) => {
    if (typeof value !== "string" || !value.trim()) return null
    const number = Number(value)
    if (!Number.isFinite(number) || number < 0 || number > max) return null
    return number
}

// Mirrors searchProperties: split on spaces, at most 5 words, each up to 40
// characters. An empty or invalid search is ignored, never a 400.
const SEARCH_FIELDS = ["title", "desc", "city", "state", "country", "address"]
const readSearch = (value) => {
    if (typeof value !== "string") return []
    const text = value.trim()
    if (!text) return []
    const words = text.split(/\s+/).filter(Boolean).slice(0, 5)
    if (words.some((word) => word.length > 40)) return []
    return words
}

const trim = (value) => (typeof value === "string" ? value.trim() : value)

const shapeProperty = (property) => ({
    _id: property._id,
    title: trim(property.title),
    price: property.price,
    city: trim(property.city),
    state: trim(property.state),
    country: trim(property.country),
    address: trim(property.address),
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaSize: property.areaSize,
    sizePostfix: property.sizePostfix,
    parking: property.parking,
    propertyType: property.propertyType,
    purpose: property.purpose,
    status: property.status,
    isFeatured: Boolean(property.isFeatured),
    totalViews: Number.isFinite(Number(property.totalViews))
        ? Number(property.totalViews)
        : 0,
    images: Array.isArray(property.images) ? property.images.slice(0, 3) : [],
    createdBy: property.createdBy
        ? {
            _id: property.createdBy._id,
            username: property.createdBy.username,
            profilePic: property.createdBy.profilePic,
        }
        : null,
})

export const getWebProperties = async (req, res) => {
    try {
        const city = readText(req.query.city, 60)
        const country = readText(req.query.country, 60)
        const propertyType = readText(req.query.propertyType, 20)
        const purpose = readText(req.query.purpose, 20)
        const sizePostfix = readText(req.query.sizePostfix, 20)
        const minPrice = readNumber(req.query.minPrice, LIMITS.price)
        const maxPrice = readNumber(req.query.maxPrice, LIMITS.price)
        const minArea = readNumber(req.query.minArea, LIMITS.area)
        const maxArea = readNumber(req.query.maxArea, LIMITS.area)
        const bedrooms = readInt(req.query.bedrooms, 1, LIMITS.count)
        const bathrooms = readInt(req.query.bathrooms, 1, LIMITS.count)
        const page = readInt(req.query.page, 1, 500) ?? 1
        const limit = readInt(req.query.limit, 1, 24) ?? DEFAULT_LIMIT
        const sortKey = readText(req.query.sort, 20)
        const sort = SORTS[sortKey] || SORTS.newest
        const words = readSearch(req.query.q)

        // Never read or return phone, desc, email or any other private field.
        const query = { isVerified: true, propertyType: { $in: WEB_TYPES } }

        // Every word is escaped, so a hostile q such as .*[( matches nothing.
        if (words.length > 0) {
            query.$or = words.flatMap((word) => {
                const regex = { $regex: escapeRegex(word), $options: "i" }
                return SEARCH_FIELDS.map((field) => ({ [field]: regex }))
            })
        }

        if (city) query.city = { $regex: `^\\s*${escapeRegex(city)}\\s*$`, $options: "i" }
        if (country) query.country = { $regex: `^\\s*${escapeRegex(country)}\\s*$`, $options: "i" }
        if (WEB_TYPES.includes(propertyType)) query.propertyType = propertyType
        if (PURPOSES.includes(purpose)) query.purpose = purpose
        if (SIZE_POSTFIXES.includes(sizePostfix)) query.sizePostfix = sizePostfix

        // The app compares price and area with $gte and $lte.
        if (minPrice !== null || maxPrice !== null) {
            query.price = {}
            if (minPrice !== null) query.price.$gte = minPrice
            if (maxPrice !== null) query.price.$lte = maxPrice
        }

        if (minArea !== null || maxArea !== null) {
            query.areaSize = {}
            if (minArea !== null) query.areaSize.$gte = minArea
            if (maxArea !== null) query.areaSize.$lte = maxArea
        }

        // The app matches bedrooms and bathrooms exactly. Its options stop at 6,
        // so 7 and up means "at least 7".
        if (bedrooms !== null) {
            query.bedrooms = bedrooms >= 7 ? { $gte: bedrooms } : bedrooms
        }
        if (bathrooms !== null) {
            query.bathrooms = bathrooms >= 7 ? { $gte: bathrooms } : bathrooms
        }

        Object.entries(AMENITY_PATHS).forEach(([key, path]) => {
            if (req.query[key] === "true") query[path] = true
        })

        const [totalProperties, properties] = await Promise.all([
            Property.countDocuments(query),
            Property.find(query)
                .select("title price city state country address bedrooms bathrooms areaSize sizePostfix parking propertyType purpose status isFeatured totalViews images createdBy")
                .populate("createdBy", "username profilePic")
                .sort(sort)
                .skip((page - 1) * limit)
                .limit(limit),
        ])

        res.set("Cache-Control", CACHE)

        return sendRes(res, 200, true, "Properties fetched successfully", {
            totalProperties,
            currentPage: page,
            totalPages: Math.ceil(totalProperties / limit),
            properties: properties.map(shapeProperty),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load properties")
    }
}

// One aggregate, real counts only. Defined before any /:id style route.
export const getWebMeta = async (req, res) => {
    try {
        const [result] = await Property.aggregate([
            { $match: { isVerified: true, propertyType: { $in: WEB_TYPES } } },
            {
                $facet: {
                    cities: [
                        { $match: { city: { $type: "string" } } },
                        { $group: { _id: { $trim: { input: "$city" } }, count: { $sum: 1 } } },
                        { $match: { _id: { $ne: "" } } },
                        { $sort: { count: -1, _id: 1 } },
                        { $limit: 60 },
                    ],
                    types: [
                        { $group: { _id: "$propertyType", count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                    ],
                    purposes: [
                        { $group: { _id: "$purpose", count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                    ],
                },
            },
        ])

        const facet = result || {}

        res.set("Cache-Control", CACHE)

        return sendRes(res, 200, true, "Filters fetched successfully", {
            cities: (facet.cities || []).map((item) => ({
                city: item._id,
                count: item.count,
            })),
            types: (facet.types || [])
                .filter((item) => WEB_TYPES.includes(item._id))
                .map((item) => ({ propertyType: item._id, count: item.count })),
            purposes: (facet.purposes || [])
                .filter((item) => PURPOSES.includes(item._id))
                .map((item) => ({ purpose: item._id, count: item.count })),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load filters")
    }
}

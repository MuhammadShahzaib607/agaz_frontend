import mongoose from "mongoose"
import User from "../models/Auth.js"
import Property from "../models/Property.js"
import PropertyView from "../models/PropertyView.js"
import { sendRes } from "../utils/responseHanlder.js"

/*
 * Admin insights: read only. Every value here is a count, an aggregate, a
 * username, a title or an id. No email, password, googleId, savedProp,
 * savedSearch or phone number ever leaves these handlers.
 */

const TIME_ZONE = "Asia/Karachi"
const CACHE = "private, no-store"
const DAY_MS = 86400000
const ROLES = ["Buyer", "Seller", "Broker"]

// The seven profile fields that decide how complete a profile is.
const PROFILE_FIELDS = [
    "firstName",
    "lastName",
    "phone",
    "country",
    "city",
    "description",
    "profilePic",
]

const SALE_BUCKETS = [
    { label: "Under 10 Lakh", from: 0, to: 1000000 },
    { label: "10 to 25 Lakh", from: 1000000, to: 2500000 },
    { label: "25 to 50 Lakh", from: 2500000, to: 5000000 },
    { label: "50 Lakh to 1 Crore", from: 5000000, to: 10000000 },
    { label: "1 to 2.5 Crore", from: 10000000, to: 25000000 },
    { label: "2.5 to 5 Crore", from: 25000000, to: 50000000 },
    { label: "Over 5 Crore", from: 50000000, to: null },
]

const RENT_BUCKETS = [
    { label: "Under 25k", from: 0, to: 25000 },
    { label: "25 to 50k", from: 25000, to: 50000 },
    { label: "50 to 100k", from: 50000, to: 100000 },
    { label: "100 to 200k", from: 100000, to: 200000 },
    { label: "Over 200k", from: 200000, to: null },
]

// ---------------------------------------------------------------------------
// Guard: the token only proves who is asking. Admin access is read from the
// database on every request, never from the token payload.
// ---------------------------------------------------------------------------
export const requireAdmin = async (req, res, next) => {
    res.set("Cache-Control", CACHE)

    const id = req.user?.id
    if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) {
        return sendRes(res, 403, false, "Admin access required")
    }

    try {
        const user = await User.findById(id).select("isAdmin").lean()
        if (!user || user.isAdmin !== true) {
            return sendRes(res, 403, false, "Admin access required")
        }
        return next()
    } catch (error) {
        return sendRes(res, 403, false, "Admin access required")
    }
}

// ---------------------------------------------------------------------------
// Time helpers. Every bucket key is produced in Asia/Karachi, so a listing
// created at 1 AM in Karachi lands on the Karachi day.
// ---------------------------------------------------------------------------
const keyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
})

const textPart = (parts, type) => {
    const part = parts.find((item) => item.type === type)
    return part ? part.value : ""
}

// "YYYY-MM-DD" in Asia/Karachi.
const dayKey = (date) => {
    const parts = keyFormatter.formatToParts(date)
    return `${textPart(parts, "year")}-${textPart(parts, "month")}-${textPart(parts, "day")}`
}

const shiftDays = (count) => new Date(Date.now() - count * DAY_MS)

// Oldest first. offset skips back from today, so lastDays(30, 30) is the
// window before the last 30 days.
const lastDays = (count, offset = 0) =>
    Array.from({ length: count }, (_, index) => dayKey(shiftDays(offset + index))).reverse()

const lastMonths = (count) => {
    const [year, month] = dayKey(new Date()).split("-").map(Number)
    const keys = []
    for (let index = count - 1; index >= 0; index -= 1) {
        const total = year * 12 + (month - 1) - index
        keys.push(`${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`)
    }
    return keys
}

// ISO year and week of a date, matching MongoDB's %G-%V output.
const isoWeekKey = (date) => {
    const thursday = new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    )
    const weekday = thursday.getUTCDay() || 7
    thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday)
    const isoYear = thursday.getUTCFullYear()
    const yearStart = Date.UTC(isoYear, 0, 1)
    const week = Math.ceil(((thursday.getTime() - yearStart) / DAY_MS + 1) / 7)
    return `${isoYear}-W${String(week).padStart(2, "0")}`
}

// The last `count` ISO weeks, oldest first, each with its Monday in Karachi.
const lastWeeks = (count) => {
    const [year, month, day] = dayKey(new Date()).split("-").map(Number)
    const monday = new Date(Date.UTC(year, month - 1, day))
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() || 7) - 1))

    const weeks = []
    for (let index = count - 1; index >= 0; index -= 1) {
        const start = new Date(monday.getTime() - index * 7 * DAY_MS)
        weeks.push({
            weekStart: start.toISOString().slice(0, 10),
            key: isoWeekKey(start),
        })
    }
    return weeks
}

const dayBucket = (field) => ({
    $dateToString: { date: field, format: "%Y-%m-%d", timezone: TIME_ZONE },
})

const monthBucket = (field) => ({
    $dateToString: { date: field, format: "%Y-%m", timezone: TIME_ZONE },
})

const countMap = (rows) =>
    new Map(rows.map((row) => [row._id, row.count ?? 0]))

const zeroFill = (keys, map) =>
    keys.map((date) => ({ date, count: map.get(date) ?? 0 }))

const sumKeys = (keys, map) => keys.reduce((total, key) => total + (map.get(key) ?? 0), 0)

const bucketIndex = (buckets) => ({
    $switch: {
        branches: buckets.slice(0, -1).map((bucket, index) => ({
            case: { $lt: [{ $ifNull: ["$price", 0] }, bucket.to] },
            then: index,
        })),
        default: buckets.length - 1,
    },
})

const readBuckets = (buckets, rows) => {
    const map = new Map(rows.map((row) => [row._id, row.count ?? 0]))
    return buckets.map((bucket, index) => ({
        label: bucket.label,
        from: bucket.from,
        to: bucket.to,
        count: map.get(index) ?? 0,
    }))
}

const cleanText = (value) => (typeof value === "string" ? value.trim() : "")

const countOf = (rows) => (rows.length > 0 ? rows[0].count ?? 0 : 0)

// ---------------------------------------------------------------------------
// GET /api/web/admin/users/summary
// ---------------------------------------------------------------------------
export const getUsersSummary = async (req, res) => {
    try {
        const profileCount = PROFILE_FIELDS.map((field) => ({
            $cond: [
                {
                    $gt: [
                        {
                            $strLenCP: {
                                $trim: {
                                    input: { $ifNull: [`$${field}`, ""] },
                                },
                            },
                        },
                        0,
                    ],
                },
                1,
                0,
            ],
        }))

        const [facet] = await User.aggregate([
            {
                $facet: {
                    total: [{ $count: "count" }],
                    admins: [{ $match: { isAdmin: true } }, { $count: "count" }],
                    roles: [{ $group: { _id: "$role", count: { $sum: 1 } } }],
                    google: [
                        { $match: { isContinueWithGoogle: true } },
                        { $count: "count" },
                    ],
                    completeness: [
                        { $project: { filled: { $add: profileCount } } },
                        { $group: { _id: "$filled", count: { $sum: 1 } } },
                    ],
                },
            },
        ])

        const result = facet || {}
        const total = countOf(result.total || [])
        const google = countOf(result.google || [])
        const roleMap = new Map((result.roles || []).map((row) => [row._id, row.count ?? 0]))

        const filled = new Map(
            (result.completeness || []).map((row) => [row._id, row.count ?? 0]),
        )
        let complete = 0
        let partial = 0
        let empty = 0
        filled.forEach((count, key) => {
            if (key >= 7) complete += count
            else if (key >= 1) partial += count
            else empty += count
        })

        const dayKeys = lastDays(30)
        const previousKeys = lastDays(30, 30)
        const monthKeys = lastMonths(12)

        const [daily, monthly, owners] = await Promise.all([
            User.aggregate([
                { $match: { createdAt: { $gte: shiftDays(61) } } },
                { $group: { _id: dayBucket("$createdAt"), count: { $sum: 1 } } },
            ]),
            User.aggregate([
                { $match: { createdAt: { $gte: shiftDays(400) } } },
                { $group: { _id: monthBucket("$createdAt"), count: { $sum: 1 } } },
            ]),
            Property.distinct("createdBy"),
        ])

        const dailyMap = countMap(daily)
        const monthlyMap = countMap(monthly)

        const recent = await User.find({})
            .select("username role createdAt")
            .sort({ createdAt: -1, _id: -1 })
            .limit(6)
            .lean()

        return sendRes(res, 200, true, "User summary fetched successfully", {
            total,
            admins: countOf(result.admins || []),
            byRole: ROLES.map((role) => ({ role, count: roleMap.get(role) ?? 0 })),
            bySignupMethod: { email: Math.max(total - google, 0), google },
            profileCompleteness: { complete, partial, empty },
            withListings: owners.filter(Boolean).length,
            signupsDaily: zeroFill(dayKeys, dailyMap),
            signupsMonthly: monthKeys.map((month) => ({
                month,
                count: monthlyMap.get(month) ?? 0,
            })),
            last30: sumKeys(dayKeys, dailyMap),
            previous30: sumKeys(previousKeys, dailyMap),
            recent: recent.map((user) => ({
                username: cleanText(user.username),
                role: ROLES.includes(user.role) ? user.role : "",
                createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : "",
            })),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load the user summary")
    }
}

// ---------------------------------------------------------------------------
// GET /api/web/admin/listings/stats
// ---------------------------------------------------------------------------
export const getListingsStats = async (req, res) => {
    try {
        // Properties carry an unreliable createdAt string, so the ObjectId
        // timestamp is the only trustworthy creation date.
        const created = { $toDate: "$_id" }
        const weeks = lastWeeks(12)
        const weekStart = mongoose.Types.ObjectId.createFromTime(
            Math.floor((Date.now() - 90 * DAY_MS) / 1000),
        )

        const [facet] = await Property.aggregate([
            {
                $facet: {
                    totals: [
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                verified: { $sum: { $cond: ["$isVerified", 1, 0] } },
                                featured: { $sum: { $cond: ["$isFeatured", 1, 0] } },
                                views: { $sum: { $ifNull: ["$totalViews", 0] } },
                            },
                        },
                    ],
                    byType: [
                        {
                            $group: {
                                _id: "$propertyType",
                                total: { $sum: 1 },
                                verified: { $sum: { $cond: ["$isVerified", 1, 0] } },
                            },
                        },
                        { $sort: { total: -1, _id: 1 } },
                    ],
                    byPurpose: [
                        { $group: { _id: "$purpose", count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                    ],
                    byStatus: [
                        { $group: { _id: "$status", count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                    ],
                    topCities: [
                        { $match: { city: { $type: "string" } } },
                        {
                            $group: {
                                _id: { $toLower: { $trim: { input: "$city" } } },
                                city: { $first: { $trim: { input: "$city" } } },
                                count: { $sum: 1 },
                            },
                        },
                        { $match: { _id: { $ne: "" } } },
                        { $sort: { count: -1, _id: 1 } },
                        { $limit: 8 },
                    ],
                    weekly: [
                        { $match: { _id: { $gte: weekStart } } },
                        {
                            $project: {
                                week: {
                                    $dateToString: {
                                        date: created,
                                        format: "%G-W%V",
                                        timezone: TIME_ZONE,
                                    },
                                },
                                verified: { $cond: ["$isVerified", 1, 0] },
                            },
                        },
                        {
                            $group: {
                                _id: "$week",
                                submitted: { $sum: 1 },
                                approved: { $sum: "$verified" },
                            },
                        },
                    ],
                    salePrices: [
                        { $match: { purpose: "For Sale" } },
                        {
                            $group: {
                                _id: bucketIndex(SALE_BUCKETS),
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    rentPrices: [
                        { $match: { purpose: "For Rent" } },
                        {
                            $group: {
                                _id: bucketIndex(RENT_BUCKETS),
                                count: { $sum: 1 },
                            },
                        },
                    ],
                    avgPrice: [
                        {
                            $group: {
                                _id: {
                                    propertyType: "$propertyType",
                                    purpose: "$purpose",
                                },
                                avg: { $avg: "$price" },
                                count: { $sum: 1 },
                            },
                        },
                        { $match: { count: { $gt: 0 } } },
                        { $sort: { "_id.propertyType": 1, "_id.purpose": 1 } },
                    ],
                },
            },
        ])

        const result = facet || {}
        const totals = (result.totals || [])[0] || {}
        const total = totals.total ?? 0
        const verified = totals.verified ?? 0

        const weekMap = new Map(
            (result.weekly || []).map((row) => [
                row._id,
                { submitted: row.submitted ?? 0, approved: row.approved ?? 0 },
            ]),
        )

        const topViewed = await Property.find({})
            .select("title city propertyType totalViews")
            .sort({ totalViews: -1, _id: -1 })
            .limit(5)
            .lean()

        return sendRes(res, 200, true, "Listing stats fetched successfully", {
            total,
            verified,
            pending: Math.max(total - verified, 0),
            featured: totals.featured ?? 0,
            byType: (result.byType || [])
                .filter((row) => row._id)
                .map((row) => ({
                    propertyType: row._id,
                    total: row.total ?? 0,
                    verified: row.verified ?? 0,
                    pending: Math.max((row.total ?? 0) - (row.verified ?? 0), 0),
                })),
            byPurpose: (result.byPurpose || [])
                .filter((row) => row._id)
                .map((row) => ({ purpose: row._id, count: row.count ?? 0 })),
            byStatus: (result.byStatus || [])
                .filter((row) => row._id)
                .map((row) => ({ status: row._id, count: row.count ?? 0 })),
            topCities: (result.topCities || []).map((row) => ({
                city: cleanText(row.city),
                count: row.count ?? 0,
            })),
            weekly: weeks.map((week) => ({
                weekStart: week.weekStart,
                submitted: weekMap.get(week.key)?.submitted ?? 0,
                approved: weekMap.get(week.key)?.approved ?? 0,
            })),
            priceBuckets: {
                sale: readBuckets(SALE_BUCKETS, result.salePrices || []),
                rent: readBuckets(RENT_BUCKETS, result.rentPrices || []),
            },
            totalViews: totals.views ?? 0,
            topViewed: topViewed.map((item) => ({
                id: String(item._id),
                title: cleanText(item.title),
                city: cleanText(item.city),
                propertyType: cleanText(item.propertyType),
                totalViews: item.totalViews ?? 0,
            })),
            avgPrice: (result.avgPrice || []).map((row) => ({
                propertyType: cleanText(row._id?.propertyType),
                purpose: cleanText(row._id?.purpose),
                avg: Math.round(row.avg ?? 0),
            })),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load the listing stats")
    }
}

// ---------------------------------------------------------------------------
// GET /api/web/admin/engagement
// ---------------------------------------------------------------------------
export const getEngagement = async (req, res) => {
    try {
        const dayKeys = lastDays(84)
        const last30Keys = lastDays(30)
        const previous30Keys = lastDays(30, 30)

        const [viewRows, savedFacet, savedTotals] = await Promise.all([
            PropertyView.aggregate([
                { $match: { viewedAt: { $gte: shiftDays(113) } } },
                { $group: { _id: dayBucket("$viewedAt"), count: { $sum: 1 } } },
            ]),
            User.aggregate([
                { $match: { savedProp: { $type: "array" } } },
                { $unwind: "$savedProp" },
                {
                    $facet: {
                        top: [
                            { $group: { _id: "$savedProp", saves: { $sum: 1 } } },
                            { $sort: { saves: -1, _id: -1 } },
                            { $limit: 5 },
                            {
                                $lookup: {
                                    from: "properties",
                                    let: { propertyId: "$_id" },
                                    pipeline: [
                                        { $match: { $expr: { $eq: ["$_id", "$$propertyId"] } } },
                                        { $project: { title: 1, city: 1 } },
                                    ],
                                    as: "property",
                                },
                            },
                        ],
                        types: [
                            { $group: { _id: "$savedProp", saves: { $sum: 1 } } },
                            {
                                $lookup: {
                                    from: "properties",
                                    let: { propertyId: "$_id" },
                                    pipeline: [
                                        { $match: { $expr: { $eq: ["$_id", "$$propertyId"] } } },
                                        { $project: { propertyType: 1 } },
                                    ],
                                    as: "property",
                                },
                            },
                            { $unwind: "$property" },
                            {
                                $group: {
                                    _id: "$property.propertyType",
                                    saves: { $sum: "$saves" },
                                },
                            },
                            { $sort: { saves: -1, _id: 1 } },
                        ],
                    },
                },
            ]),
            User.aggregate([
                {
                    $project: {
                        saves: {
                            $cond: [{ $isArray: "$savedProp" }, { $size: "$savedProp" }, 0],
                        },
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalSaves: { $sum: "$saves" },
                        usersWhoSaved: {
                            $sum: { $cond: [{ $gt: ["$saves", 0] }, 1, 0] },
                        },
                    },
                },
            ]),
        ])

        const viewMap = countMap(viewRows)
        const viewsDaily = zeroFill(dayKeys, viewMap)
        const saved = savedFacet[0] || {}
        const totals = savedTotals[0] || {}

        return sendRes(res, 200, true, "Engagement fetched successfully", {
            viewsDaily,
            viewsLast30: sumKeys(last30Keys, viewMap),
            viewsPrevious30: sumKeys(previous30Keys, viewMap),
            totalSaves: totals.totalSaves ?? 0,
            usersWhoSaved: totals.usersWhoSaved ?? 0,
            topSaved: (saved.top || [])
                .map((row) => {
                    const property = (row.property || [])[0]
                    if (!property) return null
                    return {
                        id: String(row._id),
                        title: cleanText(property.title),
                        city: cleanText(property.city),
                        saves: row.saves ?? 0,
                    }
                })
                .filter(Boolean),
            savesPerType: (saved.types || [])
                .filter((row) => row._id)
                .map((row) => ({ propertyType: row._id, saves: row.saves ?? 0 })),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load engagement")
    }
}

import Property from "../models/Property.js"
import PropertyView from "../models/PropertyView.js"
import { sendRes } from "../utils/responseHanlder.js"
import WebTrash from "./trashModel.js"

/*
 * Soft delete. A delete copies the listing into web_trash, checks the copy,
 * and only then removes the original (and its view records, exactly what the
 * existing delete controller removes). Restore inserts the stored document
 * back with the same _id.
 *
 * The pure helpers below own the document shape and the rules, so they can be
 * unit tested without a database.
 */

const OBJECT_ID = /^[a-f0-9]{24}$/i
const DAY_MS = 86400000
const KEEP_DAYS = 30
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60000
const MAX_TITLE_QUERY = 40

const CACHE = "private, no-store"

const hours = (value) => (typeof value === "string" ? value.trim() : "")

// The listing fields an admin already sees in the admin detail drawer.
const PREVIEW_FIELDS = [
    "_id",
    "title",
    "desc",
    "price",
    "address",
    "city",
    "state",
    "country",
    "phone",
    "bedrooms",
    "bathrooms",
    "parking",
    "areaSize",
    "sizePostfix",
    "propertyType",
    "purpose",
    "status",
    "images",
    "utilities",
    "security",
    "extraFeatures",
    "totalViews",
    "isVerified",
    "isFeatured",
    "createdAt",
    "createdBy",
]

// ---------------------------------------------------------------------------
// Pure helpers (no database, unit tested).
// ---------------------------------------------------------------------------

/** Whole days left before the TTL removes the trash copy. */
export function daysLeft(expireAt, now = new Date()) {
    const end = new Date(expireAt).getTime()
    if (!Number.isFinite(end)) return 0
    return Math.max(0, Math.ceil((end - now.getTime()) / DAY_MS))
}

/** True when the listing belongs to this user. */
export function isOwner(property, userId) {
    if (!property || !userId) return false
    const owner = property.createdBy
    const ownerId =
        owner && typeof owner === "object" ? owner._id || owner.id : owner
    return Boolean(ownerId) && String(ownerId) === String(userId)
}

/** The plain copy of a property, with every field kept. */
export function plainProperty(property) {
    const source =
        property && typeof property.toObject === "function"
            ? property.toObject({ depopulate: false })
            : property || {}
    const plain = { ...source }
    delete plain.__v
    return plain
}

/** The web_trash document for one property and one actor. */
export function buildTrashDoc(property, actor = {}, now = new Date()) {
    const data = plainProperty(property)
    const owner =
        data.createdBy && typeof data.createdBy === "object"
            ? data.createdBy
            : null
    const ownerId = owner ? owner._id || owner.id : data.createdBy
    // The stored document keeps the plain owner id, never a populated user.
    data.createdBy = ownerId
    const cover = Array.isArray(data.images) && data.images[0] ? data.images[0] : ""

    return {
        propertyId: data._id,
        data,
        meta: {
            title: hours(data.title),
            propertyType: hours(data.propertyType),
            purpose: hours(data.purpose),
            city: hours(data.city),
            price: Number(data.price) || 0,
            cover,
            ownerId,
            ownerUsername: owner ? hours(owner.username) : "",
            wasVerified: data.isVerified === true,
            wasFeatured: data.isFeatured === true,
        },
        deletedBy: actor.id,
        deletedByRole: actor.role === "owner" ? "owner" : "admin",
        deletedAt: now,
        expireAt: new Date(now.getTime() + KEEP_DAYS * DAY_MS),
        status: "trashed",
    }
}

/**
 * The property document a restore writes back. Every stored field is kept and
 * only isVerified changes: a restored listing goes back to review unless the
 * admin asked to keep it verified.
 */
export function buildRestoreDoc(trashDoc, options = {}) {
    const data = { ...(trashDoc?.data || {}) }
    data.isVerified = options.keepVerified === true && data.isVerified === true
    return data
}

/** The cleaned listing preview an admin reads from the trash. */
export function previewDoc(data) {
    const source = data || {}
    const preview = {}
    PREVIEW_FIELDS.forEach((key) => {
        if (source[key] !== undefined) preview[key] = source[key]
    })
    return preview
}

/** One trash list row. */
export function trashRow(doc, now = new Date()) {
    const meta = doc.meta || {}
    return {
        id: String(doc._id),
        propertyId: String(doc.propertyId),
        title: hours(meta.title),
        propertyType: hours(meta.propertyType),
        purpose: hours(meta.purpose),
        city: hours(meta.city),
        price: Number(meta.price) || 0,
        cover: hours(meta.cover),
        ownerUsername: hours(meta.ownerUsername),
        deletedAt: doc.deletedAt ? new Date(doc.deletedAt).toISOString() : "",
        deletedByRole: doc.deletedByRole === "owner" ? "owner" : "admin",
        daysLeft: daysLeft(doc.expireAt, now),
        wasVerified: meta.wasVerified === true,
    }
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// ---------------------------------------------------------------------------
// Write rate limit: 30 writes a minute per user, in memory.
// ---------------------------------------------------------------------------
const hits = new Map()

function tooManyWrites(userId) {
    const key = String(userId || "")
    const now = Date.now()
    const list = (hits.get(key) || []).filter((time) => now - time < RATE_WINDOW_MS)
    if (list.length >= RATE_LIMIT) {
        hits.set(key, list)
        return true
    }
    list.push(now)
    hits.set(key, list)
    if (hits.size > 5000) hits.clear()
    return false
}

const invalidId = (value) => typeof value !== "string" || !OBJECT_ID.test(value)

// ---------------------------------------------------------------------------
// Move: copy, verify the copy, then delete the original.
// ---------------------------------------------------------------------------
async function moveProperty(propertyId, actor, res, { ownOnly = false } = {}) {
    if (invalidId(propertyId)) {
        return sendRes(res, 400, false, "A valid property id is required")
    }
    if (tooManyWrites(actor.id)) {
        return sendRes(res, 429, false, "Too many requests. Please try again shortly.")
    }

    let property
    try {
        property = await Property.findById(propertyId)
            .populate("createdBy", "username")
            .lean()
    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error")
    }

    if (!property) return sendRes(res, 404, false, "Property not found")

    if (ownOnly && !isOwner(property, actor.id)) {
        return sendRes(res, 403, false, "You can only delete your own listing")
    }

    const doc = buildTrashDoc(property, {
        id: actor.id,
        role: ownOnly ? "owner" : "admin",
    })

    // 1. Copy first. A duplicate key means it is already in the trash.
    let inserted = false
    try {
        const result = await WebTrash.updateOne(
            { propertyId: doc.propertyId },
            { $setOnInsert: doc },
            { upsert: true },
        )
        inserted = result.upsertedCount === 1
    } catch (error) {
        return sendRes(res, 500, false, "Could not move the listing to the trash")
    }

    // 2. The copy must be readable before the original goes anywhere.
    try {
        const copy = await WebTrash.findOne({ propertyId: doc.propertyId })
            .select("data")
            .lean()
        if (!copy || !copy.data || String(copy.data._id) !== String(doc.propertyId)) {
            throw new Error("Trash copy missing")
        }
    } catch (error) {
        if (inserted) {
            await WebTrash.deleteOne({ propertyId: doc.propertyId }).catch(() => {})
        }
        return sendRes(res, 500, false, "Could not move the listing to the trash")
    }

    // 3. Only now remove the original, in the same order the old controller did.
    try {
        await Property.deleteOne({ _id: doc.propertyId })
    } catch (error) {
        if (inserted) {
            await WebTrash.deleteOne({ propertyId: doc.propertyId }).catch(() => {})
        }
        return sendRes(res, 500, false, "Could not delete the listing")
    }

    await PropertyView.deleteMany({ propertyId: doc.propertyId }).catch(() => {})

    const stored = await WebTrash.findOne({ propertyId: doc.propertyId })
        .select("_id")
        .lean()
        .catch(() => null)

    return sendRes(res, 200, true, "Moved to Trash", {
        trashId: stored ? String(stored._id) : "",
        propertyId: String(doc.propertyId),
    })
}

/** POST /trash/move (admin) */
export async function moveToTrash(req, res) {
    const propertyId = req.body?.propertyId
    return moveProperty(propertyId, { id: req.user?.id, role: "admin" }, res)
}

/** POST /trash/move-own (the listing owner) */
export async function moveOwnToTrash(req, res) {
    const propertyId = req.body?.propertyId
    return moveProperty(propertyId, { id: req.user?.id, role: "owner" }, res, {
        ownOnly: true,
    })
}

/** GET /trash (admin) */
export async function getTrash(req, res) {
    const page = Math.min(50, Math.max(1, Number.parseInt(req.query.page, 10) || 1))
    const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const sort = req.query.sort === "oldest" ? 1 : -1
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, MAX_TITLE_QUERY) : ""

    const query = {}
    if (q) {
        const pattern = new RegExp(escapeRegex(q), "i")
        query.$or = [{ "meta.title": pattern }, { "meta.city": pattern }]
    }

    try {
        const [docs, total] = await Promise.all([
            WebTrash.find(query)
                .sort({ deletedAt: sort })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            WebTrash.countDocuments(query),
        ])

        const now = new Date()
        return sendRes(res, 200, true, "Trash", {
            items: docs.map((doc) => trashRow(doc, now)),
            total,
            currentPage: page,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        })
    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error")
    }
}

/** GET /trash/count (admin) */
export async function getTrashCount(req, res) {
    try {
        const count = await WebTrash.countDocuments({})
        return sendRes(res, 200, true, "Trash count", { count })
    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error")
    }
}

/** GET /trash/:propertyId (admin, read only preview) */
export async function getTrashItem(req, res) {
    const { propertyId } = req.params
    if (invalidId(propertyId)) {
        return sendRes(res, 400, false, "A valid property id is required")
    }

    try {
        const doc = await WebTrash.findOne({ propertyId }).lean()
        if (!doc) return sendRes(res, 404, false, "Trashed listing not found")

        const data = previewDoc(doc.data)
        return sendRes(res, 200, true, "Trashed listing", {
            id: String(doc._id),
            propertyId: String(doc.propertyId),
            deletedAt: doc.deletedAt ? new Date(doc.deletedAt).toISOString() : "",
            deletedByRole: doc.deletedByRole === "owner" ? "owner" : "admin",
            daysLeft: daysLeft(doc.expireAt),
            property: {
                ...data,
                createdBy: data.createdBy
                    ? {
                          _id: String(data.createdBy._id || data.createdBy),
                          username: hours(doc.meta?.ownerUsername),
                      }
                    : null,
            },
        })
    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error")
    }
}

/** POST /trash/restore (admin) */
export async function restoreTrash(req, res) {
    const propertyId = req.body?.propertyId
    if (invalidId(propertyId)) {
        return sendRes(res, 400, false, "A valid property id is required")
    }
    if (tooManyWrites(req.user?.id)) {
        return sendRes(res, 429, false, "Too many requests. Please try again shortly.")
    }

    const keepVerified = req.body?.keepVerified === true

    let doc
    try {
        doc = await WebTrash.findOneAndUpdate(
            { propertyId, status: "trashed" },
            { $set: { status: "restoring" } },
            { new: true },
        ).lean()
    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error")
    }

    if (!doc) {
        return sendRes(res, 404, false, "Trashed listing not found")
    }

    const data = buildRestoreDoc(doc, { keepVerified })

    try {
        await Property.collection.insertOne(data)
    } catch (error) {
        const duplicate = error?.code === 11000
        await WebTrash.updateOne(
            { propertyId },
            { $set: { status: "trashed" } },
        ).catch(() => {})
        if (duplicate) {
            return sendRes(res, 409, false, "A listing with this id already exists")
        }
        return sendRes(res, 500, false, "Could not restore the listing")
    }

    await WebTrash.deleteOne({ propertyId }).catch(() => {})

    return sendRes(res, 200, true, "Listing restored", {
        propertyId: String(propertyId),
        isVerified: data.isVerified === true,
    })
}

/** DELETE /trash/:propertyId (admin) */
export async function deleteTrashItem(req, res) {
    const { propertyId } = req.params
    if (invalidId(propertyId)) {
        return sendRes(res, 400, false, "A valid property id is required")
    }
    if (tooManyWrites(req.user?.id)) {
        return sendRes(res, 429, false, "Too many requests. Please try again shortly.")
    }

    try {
        await WebTrash.deleteOne({ propertyId })
        return sendRes(res, 200, true, "Deleted forever", { propertyId })
    } catch (error) {
        return sendRes(res, 500, false, "Could not delete the listing")
    }
}

/** POST /trash/empty (admin, { confirm: "EMPTY" }) */
export async function emptyTrash(req, res) {
    if (req.body?.confirm !== "EMPTY") {
        return sendRes(res, 400, false, "Type EMPTY to confirm")
    }
    if (tooManyWrites(req.user?.id)) {
        return sendRes(res, 429, false, "Too many requests. Please try again shortly.")
    }

    try {
        const result = await WebTrash.deleteMany({})
        return sendRes(res, 200, true, "Trash emptied", {
            deleted: result.deletedCount || 0,
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not empty the trash")
    }
}

import mongoose from "mongoose"
import Property from "../models/Property.js"
import WebNotification from "./notificationModel.js"
import { sendRes } from "../utils/responseHanlder.js"

/*
 * Admin review notifications.
 *
 * Notifications are created lazily: no existing route had to change. Every
 * summary read compares pending listings with the notification documents and
 * plans the differences. The only collection this feature writes is
 * web_notifications.
 */

const CACHE = "private, no-store"
const DAY_MS = 86400000
const RECONCILE_LIMIT = 500
const OPEN_LIMIT = 500
const THROTTLE_MS = 5000
const FORCE_WINDOW_MS = 60000
const FORCE_MAX = 6
const POST_WINDOW_MS = 60000
const POST_MAX = 60
const LIST_STATUSES = ["pending", "unread", "resolved"]
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i

// ---------------------------------------------------------------------------
// Pure helpers. No database, no request, no clock unless passed in.
// ---------------------------------------------------------------------------
const text = (value) => (typeof value === "string" ? value.trim() : "")

const httpsUrl = (value) => {
    const url = text(value)
    return /^https:\/\//i.test(url) ? url : ""
}

// The ObjectId carries the real creation time; createdAt is unreliable.
export const submittedAtOf = (id) => {
    const hex = String(id ?? "").slice(0, 8)
    if (!/^[a-f0-9]{8}$/i.test(hex)) return new Date(0)
    return new Date(parseInt(hex, 16) * 1000)
}

// Trimmed strings, a number price, and only an https cover. No email, phone or
// description ever enters the snapshot.
export const snapshotOf = (property) => {
    if (!property || typeof property !== "object") return null

    const owner =
        property.createdBy && typeof property.createdBy === "object"
            ? property.createdBy
            : null
    const price = Number(property.price)

    return {
        title: text(property.title),
        propertyType: text(property.propertyType),
        purpose: text(property.purpose),
        city: text(property.city),
        price: Number.isFinite(price) ? price : 0,
        cover: httpsUrl(Array.isArray(property.images) ? property.images[0] : ""),
        ownerId: owner && owner._id ? String(owner._id) : "",
        ownerUsername: owner ? text(owner.username) : "",
    }
}

/**
 * The whole reconcile decision, pure:
 * - toInsert: a pending listing with no notification yet.
 * - toReopen: a pending listing whose notification was approved or removed,
 *   so it became unverified again and needs a fresh review.
 * - toResolve: a pending notification whose property is no longer pending,
 *   approved when the property still exists and is verified, removed otherwise.
 *
 * When the pending list reached the 500 cap it is incomplete by definition, so
 * nothing is resolved from it.
 */
export function planReconcile({
    pendingProps = [],
    notifForPending = [],
    openNotifs = [],
    propsById = new Map(),
} = {}) {
    const toInsert = []
    const toReopen = []
    const toResolve = []

    const pending = Array.isArray(pendingProps) ? pendingProps : []
    const existing = new Map()

    ;(Array.isArray(notifForPending) ? notifForPending : []).forEach((notif) => {
        if (!notif || !notif.propertyId) return
        existing.set(String(notif.propertyId), notif)
    })

    pending.forEach((property) => {
        if (!property || !property._id) return
        const id = String(property._id)
        const notif = existing.get(id)

        if (!notif) {
            toInsert.push({
                propertyId: id,
                submittedAt: submittedAtOf(id),
                snapshot: snapshotOf(property),
            })
            return
        }

        if (notif.status !== "pending") {
            toReopen.push(String(notif._id))
        }
    })

    if (pending.length < RECONCILE_LIMIT) {
        const byId = propsById instanceof Map ? propsById : new Map()

        ;(Array.isArray(openNotifs) ? openNotifs : []).forEach((notif) => {
            if (!notif || !notif._id) return
            // The query already asks for pending rows. A projection without
            // status used to drop every one of them here, so a missing status
            // now counts as pending instead of skipping the row.
            if (notif.status && notif.status !== "pending") return

            const property = byId.get(String(notif.propertyId))

            // The property still exists and is still unverified: the
            // notification stays pending. Only a verified listing is approved
            // and only a deleted one is removed.
            if (property && property.isVerified !== true) return

            toResolve.push({
                id: String(notif._id),
                status: property ? "approved" : "removed",
            })
        })
    }

    return { toInsert, toReopen, toResolve }
}

// ---------------------------------------------------------------------------
// Throttles. Module level, so a busy admin cannot hammer the database.
// ---------------------------------------------------------------------------
let lastReconcileAt = 0
const forceHits = new Map()
const postHits = new Map()

const underWindow = (store, key, max, windowMs) => {
    const now = Date.now()
    const entry = store.get(key)
    if (!entry || now - entry.start >= windowMs) {
        store.set(key, { start: now, count: 1 })
        return true
    }
    if (entry.count >= max) return false
    entry.count += 1
    return true
}

const allowForce = (adminId) =>
    typeof adminId === "string" && adminId
        ? underWindow(forceHits, adminId, FORCE_MAX, FORCE_WINDOW_MS)
        : false

const allowPost = (adminId) =>
    typeof adminId === "string" && adminId
        ? underWindow(postHits, adminId, POST_MAX, POST_WINDOW_MS)
        : false

// ---------------------------------------------------------------------------
// Reconcile. Catches every error: a failed reconcile never breaks the read.
// ---------------------------------------------------------------------------
export async function reconcileNotifications({ force = false, adminId = "" } = {}) {
    const forced = force === true && allowForce(adminId)
    const now = Date.now()

    if (!forced) {
        if (now - lastReconcileAt < THROTTLE_MS) return { skipped: true }
        lastReconcileAt = now
    }

    try {
        const pendingProps = await Property.find({ isVerified: false })
            .sort({ _id: -1 })
            .limit(RECONCILE_LIMIT)
            .select("_id title propertyType purpose city price images createdBy")
            .populate("createdBy", "username")
            .lean()

        const pendingIds = pendingProps.map((property) => property._id)

        const [notifForPending, openNotifs] = await Promise.all([
            WebNotification.find({
                type: "listing_pending",
                propertyId: { $in: pendingIds },
            })
                .select("_id propertyId status")
                .lean(),
            WebNotification.find({
                type: "listing_pending",
                status: "pending",
                propertyId: { $nin: pendingIds },
            })
                .select("_id propertyId status")
                .limit(OPEN_LIMIT)
                .lean(),
        ])

        const openIds = openNotifs
            .map((notif) => notif.propertyId)
            .filter(Boolean)

        const propsBehind =
            openIds.length > 0
                ? await Property.find({ _id: { $in: openIds } })
                      .select("_id isVerified")
                      .lean()
                : []

        const propsById = new Map(
            propsBehind.map((property) => [String(property._id), property]),
        )

        const plan = planReconcile({
            pendingProps,
            notifForPending,
            openNotifs,
            propsById,
        })

        const resolvedAt = new Date()
        const expireAt = new Date(resolvedAt.getTime() + 30 * DAY_MS)
        const operations = []

        plan.toInsert.forEach((item) => {
            if (!item.snapshot || !OBJECT_ID_PATTERN.test(item.propertyId)) return
            const propertyId = new mongoose.Types.ObjectId(item.propertyId)
            operations.push({
                updateOne: {
                    filter: { type: "listing_pending", propertyId },
                    update: {
                        $setOnInsert: {
                            type: "listing_pending",
                            audience: "admins",
                            propertyId,
                            status: "pending",
                            submittedAt: item.submittedAt,
                            resolvedAt: null,
                            expireAt: null,
                            snapshot: item.snapshot,
                            readBy: [],
                        },
                    },
                    upsert: true,
                },
            })
        })

        plan.toReopen.forEach((id) => {
            if (!OBJECT_ID_PATTERN.test(id)) return
            operations.push({
                updateOne: {
                    filter: { _id: new mongoose.Types.ObjectId(id) },
                    update: {
                        $set: {
                            status: "pending",
                            resolvedAt: null,
                            expireAt: null,
                            readBy: [],
                        },
                    },
                },
            })
        })

        plan.toResolve.forEach((item) => {
            if (!OBJECT_ID_PATTERN.test(item.id)) return
            operations.push({
                updateOne: {
                    filter: { _id: new mongoose.Types.ObjectId(item.id) },
                    update: {
                        $set: {
                            status: item.status,
                            resolvedAt,
                            expireAt,
                        },
                    },
                },
            })
        })

        if (operations.length > 0) {
            await WebNotification.bulkWrite(operations, { ordered: false })
        }

        return {
            ok: true,
            inserted: plan.toInsert.length,
            reopened: plan.toReopen.length,
            resolved: plan.toResolve.length,
        }
    } catch (error) {
        // A duplicate key only means another request inserted the same row.
        if (error && error.code === 11000) return { ok: false, duplicate: true }
        return { ok: false }
    }
}

// ---------------------------------------------------------------------------
// GET /api/web/admin/notifications/summary
// ---------------------------------------------------------------------------
export const getNotificationSummary = async (req, res) => {
    try {
        res.set("Cache-Control", CACHE)
        const adminId = req.user?.id
        const force = req.query.force === "1"

        await reconcileNotifications({ force, adminId })

        // One definition for every surface: Pending is a pending notification,
        // exactly like the tabs and the list. The reconcile above keeps that
        // number equal to the pending listings.
        const [pendingCount, unreadCount, resolvedCount, newest] =
            await Promise.all([
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: "pending",
                }),
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: "pending",
                    readBy: { $ne: adminId },
                }),
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: { $in: ["approved", "removed"] },
                }),
                WebNotification.findOne({
                    type: "listing_pending",
                    status: "pending",
                })
                    .sort({ submittedAt: -1 })
                    .select("submittedAt")
                    .lean(),
            ])

        return sendRes(res, 200, true, "Notification summary fetched", {
            pendingCount,
            unreadCount,
            resolvedCount,
            newestSubmittedAt:
                newest?.submittedAt instanceof Date
                    ? newest.submittedAt.toISOString()
                    : null,
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load notifications")
    }
}

// ---------------------------------------------------------------------------
// GET /api/web/admin/notifications
// ---------------------------------------------------------------------------
const readBounded = (value, min, max, fallback) => {
    if (value === undefined) return { value: fallback }
    const number = Number(value)
    if (!Number.isInteger(number) || number < min || number > max) {
        return { invalid: true }
    }
    return { value: number }
}

const shapeNotification = (notif, adminId) => {
    const snapshot = notif.snapshot || {}

    return {
        id: String(notif._id),
        propertyId: notif.propertyId ? String(notif.propertyId) : "",
        status: notif.status,
        read:
            Array.isArray(notif.readBy) &&
            notif.readBy.some((id) => String(id) === String(adminId)),
        submittedAt:
            notif.submittedAt instanceof Date
                ? notif.submittedAt.toISOString()
                : null,
        resolvedAt:
            notif.resolvedAt instanceof Date
                ? notif.resolvedAt.toISOString()
                : null,
        title: text(snapshot.title),
        propertyType: text(snapshot.propertyType),
        purpose: text(snapshot.purpose),
        city: text(snapshot.city),
        price: Number.isFinite(Number(snapshot.price))
            ? Number(snapshot.price)
            : 0,
        cover: text(snapshot.cover),
        ownerUsername: text(snapshot.ownerUsername),
    }
}

export const getNotifications = async (req, res) => {
    try {
        res.set("Cache-Control", CACHE)
        const adminId = req.user?.id
        const status =
            req.query.status === undefined ? "pending" : req.query.status

        if (typeof status !== "string" || !LIST_STATUSES.includes(status)) {
            return sendRes(res, 400, false, "Invalid request")
        }

        const page = readBounded(req.query.page, 1, 50, 1)
        const limit = readBounded(req.query.limit, 1, 20, 10)

        if (page.invalid || limit.invalid) {
            return sendRes(res, 400, false, "Invalid request")
        }

        const filter = { type: "listing_pending" }
        if (status === "resolved") {
            filter.status = { $in: ["approved", "removed"] }
        } else {
            filter.status = "pending"
            if (status === "unread") filter.readBy = { $ne: adminId }
        }

        const sort = status === "resolved" ? { resolvedAt: -1 } : { submittedAt: -1 }

        const [rows, total, pendingCount, unreadCount, resolvedCount] =
            await Promise.all([
                WebNotification.find(filter)
                    .sort(sort)
                    .skip((page.value - 1) * limit.value)
                    .limit(limit.value)
                    .lean(),
                WebNotification.countDocuments(filter),
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: "pending",
                }),
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: "pending",
                    readBy: { $ne: adminId },
                }),
                WebNotification.countDocuments({
                    type: "listing_pending",
                    status: { $in: ["approved", "removed"] },
                }),
            ])

        // The one extra read field a card shows. Only the number, never a
        // private property field.
        const propertyIds = rows
            .map((notif) => notif.propertyId)
            .filter(Boolean)
        const views =
            propertyIds.length > 0
                ? await Property.find({ _id: { $in: propertyIds } })
                      .select("_id totalViews")
                      .lean()
                : []
        const viewsById = new Map(
            views.map((property) => [
                String(property._id),
                Number.isFinite(Number(property.totalViews))
                    ? Number(property.totalViews)
                    : 0,
            ]),
        )

        return sendRes(res, 200, true, "Notifications fetched", {
            items: rows.map((notif) => ({
                ...shapeNotification(notif, adminId),
                totalViews: viewsById.get(String(notif.propertyId)) ?? 0,
            })),
            total,
            currentPage: page.value,
            totalPages: Math.ceil(total / limit.value),
            counts: {
                pending: pendingCount,
                unread: unreadCount,
                resolved: resolvedCount,
            },
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not load notifications")
    }
}

// ---------------------------------------------------------------------------
// POST /api/web/admin/notifications/read  { ids: [...] }
// ---------------------------------------------------------------------------
export const markNotificationsRead = async (req, res) => {
    try {
        res.set("Cache-Control", CACHE)
        const adminId = req.user?.id

        if (!allowPost(adminId)) {
            return sendRes(
                res,
                429,
                false,
                "Too many requests. Please wait a minute and try again.",
            )
        }

        const ids = req.body?.ids
        if (
            !Array.isArray(ids) ||
            ids.length < 1 ||
            ids.length > 50 ||
            ids.some((id) => typeof id !== "string" || !OBJECT_ID_PATTERN.test(id))
        ) {
            return sendRes(res, 400, false, "Invalid notification ids")
        }

        const unique = [...new Set(ids)].map(
            (id) => new mongoose.Types.ObjectId(id),
        )

        const result = await WebNotification.updateMany(
            { _id: { $in: unique } },
            { $addToSet: { readBy: new mongoose.Types.ObjectId(adminId) } },
        )

        return sendRes(res, 200, true, "Notifications marked as read", {
            modified: result.modifiedCount ?? 0,
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not update notifications")
    }
}

// ---------------------------------------------------------------------------
// POST /api/web/admin/notifications/read-all
// ---------------------------------------------------------------------------
export const markAllNotificationsRead = async (req, res) => {
    try {
        res.set("Cache-Control", CACHE)
        const adminId = req.user?.id

        if (!allowPost(adminId)) {
            return sendRes(
                res,
                429,
                false,
                "Too many requests. Please wait a minute and try again.",
            )
        }

        const result = await WebNotification.updateMany(
            {
                type: "listing_pending",
                status: "pending",
                readBy: { $ne: adminId },
            },
            { $addToSet: { readBy: new mongoose.Types.ObjectId(adminId) } },
        )

        return sendRes(res, 200, true, "Notifications marked as read", {
            modified: result.modifiedCount ?? 0,
        })
    } catch (error) {
        return sendRes(res, 500, false, "Could not update notifications")
    }
}

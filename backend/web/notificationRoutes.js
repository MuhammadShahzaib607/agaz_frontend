import express from "express"
import {
    getNotificationSummary,
    getNotifications,
    markAllNotificationsRead,
    markNotificationsRead,
} from "./notificationControllers.js"

/*
 * Mounted inside adminRoutes, so verifyToken and the live isAdmin check in the
 * database run before any of these handlers. Every route answers with
 * Cache-Control: private, no-store.
 */
const router = express.Router()

router.get("/summary", getNotificationSummary)
router.get("/", getNotifications)
router.post("/read", markNotificationsRead)
router.post("/read-all", markAllNotificationsRead)

export default router

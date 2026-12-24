import express from "express"
import { verifyToken } from "../utils/verifyToken.js"
import {
    getEngagement,
    getListingsStats,
    getUsersSummary,
    requireAdmin,
} from "./adminControllers.js"

const router = express.Router()

// Admin only: the token first, then a live isAdmin check against the database.
// Every route is read only and answers with Cache-Control: private, no-store.
router.use(verifyToken, requireAdmin)

router.get("/users/summary", getUsersSummary)
router.get("/listings/stats", getListingsStats)
router.get("/engagement", getEngagement)

import notificationRoutes from "./notificationRoutes.js"; router.use("/notifications", notificationRoutes)
import trashRoutes from "./trashRoutes.js"; router.use("/trash", trashRoutes)

export default router

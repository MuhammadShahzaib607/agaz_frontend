import express from "express"
import {
    deleteTrashItem,
    emptyTrash,
    getTrash,
    getTrashCount,
    getTrashItem,
    moveToTrash,
    restoreTrash,
} from "./trashControllers.js"

/*
 * Mounted inside adminRoutes, so verifyToken and the live isAdmin check in the
 * database run before every handler here. The owner route (move-own) lives in
 * webRoutes.js behind verifyToken only. Every answer is private, no-store.
 */
const router = express.Router()

router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store")
    next()
})

router.get("/count", getTrashCount)
router.get("/", getTrash)
router.post("/move", moveToTrash)
router.post("/restore", restoreTrash)
router.post("/empty", emptyTrash)
router.get("/:propertyId", getTrashItem)
router.delete("/:propertyId", deleteTrashItem)

export default router

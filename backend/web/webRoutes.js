import express from "express"
import { getWebMeta, getWebProperties } from "./webControllers.js"
import { verifyToken } from "../utils/verifyToken.js"
import { moveOwnToTrash } from "./trashControllers.js"

const router = express.Router()

// Public: no token, read only. Used by the marketing website.
router.get("/meta", getWebMeta)
router.get("/properties", getWebProperties)

// Signed in owner only: a delete becomes a 30 day trash copy. The handler
// checks that the listing belongs to the caller. No admin guard here.
router.post("/trash/move-own", verifyToken, moveOwnToTrash)

import adminRoutes from "./adminRoutes.js"; router.use("/admin", adminRoutes)

export default router

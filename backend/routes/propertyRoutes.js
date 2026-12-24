import express from "express"
import { verifyToken } from "../utils/verifyToken.js";
import { createProperty, deleteProperty, editProperty, featureProperty, getAllPropertiesForAdmin, getFeaturedProperties, getFilteredProperties, getSavedProperties, getSingleProperty, getUserProperties, handleSaveProperty, removeSavedProperty, searchProperties, trackPropertyView, verifyProperty } from "../controllers/propertyControllers.js";

const router = express.Router()

router.post("/list-property", verifyToken, createProperty)
router.post("/track-view", verifyToken, trackPropertyView)
router.put("/verify-property", verifyToken, verifyProperty)
router.put("/feature-property", verifyToken, featureProperty)
router.put("/edit-property", verifyToken, editProperty)
router.delete("/delete-property", verifyToken, deleteProperty)
router.get("/all", verifyToken, getFilteredProperties)
router.get("/userProperties", verifyToken, getUserProperties) 
router.get("/admin/all", verifyToken, getAllPropertiesForAdmin) 
router.put("/save", verifyToken, handleSaveProperty);
router.put("/unsave", verifyToken, removeSavedProperty);
router.get("/my-favorites", verifyToken, getSavedProperties);
router.post("/search-properties", verifyToken, searchProperties);
router.get("/featured-properties", verifyToken, getFeaturedProperties);
router.get("/:id", verifyToken, getSingleProperty);

export default router;
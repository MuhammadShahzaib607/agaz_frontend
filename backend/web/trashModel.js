import mongoose from "mongoose"

/*
 * The deleted listing bin. One document per trashed listing, in its own
 * collection (web_trash). Nothing else is written by this feature.
 *
 * `data` holds the original property document exactly as it was, so a restore
 * puts back the same _id, owner, photos, amenities, views and flags. The TTL
 * index drops a trashed listing 30 days after it was deleted.
 */

const metaSchema = new mongoose.Schema(
    {
        title: { type: String, default: "" },
        propertyType: { type: String, default: "" },
        purpose: { type: String, default: "" },
        city: { type: String, default: "" },
        price: { type: Number, default: 0 },
        cover: { type: String, default: "" },
        ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        ownerUsername: { type: String, default: "" },
        wasVerified: { type: Boolean, default: false },
        wasFeatured: { type: Boolean, default: false },
    },
    { _id: false },
)

const trashSchema = new mongoose.Schema(
    {
        propertyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Property",
            required: true,
        },
        // The full original document, as a plain object.
        data: { type: mongoose.Schema.Types.Mixed, required: true },
        meta: { type: metaSchema, default: () => ({}) },
        deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        deletedByRole: { type: String, enum: ["admin", "owner"], default: "admin" },
        deletedAt: { type: Date, default: Date.now },
        expireAt: { type: Date },
        status: {
            type: String,
            enum: ["trashed", "restoring"],
            default: "trashed",
        },
    },
    { timestamps: true, collection: "web_trash" },
)

trashSchema.index({ propertyId: 1 }, { unique: true })
trashSchema.index({ deletedAt: -1 })
trashSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 })

// Serverless safe: a reloaded module reuses the compiled model.
const WebTrash =
    mongoose.models.WebTrash || mongoose.model("WebTrash", trashSchema)

export default WebTrash

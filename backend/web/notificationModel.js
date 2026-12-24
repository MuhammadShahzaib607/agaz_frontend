import mongoose from "mongoose"

/*
 * Review notifications for admins. One document per pending listing, in its
 * own collection (web_notifications). Nothing here touches properties, users
 * or any other collection.
 *
 * The unique { type, propertyId } pair means a listing can never produce two
 * pending notifications, and the TTL index drops a resolved notification 30
 * days after it was resolved.
 */

const snapshotSchema = new mongoose.Schema(
    {
        title: { type: String, default: "" },
        propertyType: { type: String, default: "" },
        purpose: { type: String, default: "" },
        city: { type: String, default: "" },
        price: { type: Number, default: 0 },
        cover: { type: String, default: "" },
        ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        ownerUsername: { type: String, default: "" },
    },
    { _id: false },
)

const notificationSchema = new mongoose.Schema(
    {
        type: { type: String, enum: ["listing_pending"], required: true },
        audience: { type: String, enum: ["admins"], default: "admins" },
        propertyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Property",
            required: true,
        },
        status: {
            type: String,
            enum: ["pending", "approved", "removed"],
            default: "pending",
        },
        // Derived from the property ObjectId, never from createdAt.
        submittedAt: { type: Date },
        resolvedAt: { type: Date },
        expireAt: { type: Date },
        snapshot: { type: snapshotSchema, default: () => ({}) },
        readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    },
    { timestamps: true, collection: "web_notifications" },
)

notificationSchema.index({ type: 1, propertyId: 1 }, { unique: true })
notificationSchema.index({ audience: 1, status: 1, submittedAt: -1 })
notificationSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 })

// Serverless safe: a reloaded module reuses the compiled model.
const WebNotification =
    mongoose.models.WebNotification ||
    mongoose.model("WebNotification", notificationSchema)

export default WebNotification

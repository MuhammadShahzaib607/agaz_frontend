import mongoose from "mongoose"

const propertyViewSchema = new mongoose.Schema({
    propertyId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Property', 
        required: true 
    },
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    viewedAt: { 
        type: Date, 
        default: Date.now 
    }
});

propertyViewSchema.index({ propertyId: 1, userId: 1 }, { unique: true });

export default mongoose.model('PropertyView', propertyViewSchema);
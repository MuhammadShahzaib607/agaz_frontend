import mongoose from "mongoose"

const propertySchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    desc: { type: String, required: true },
    price: { type: Number, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    phone: { type: String, required: true },
    
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    areaSize: { type: Number, required: true },
    parking: { type: Number, default: 0 },
    
    propertyType: { 
        type: String, 
        enum: ['House', 'Apartment', 'Plot', 'Commercial', 'Office'], 
        required: true 
    },
    purpose: { 
        type: String, 
        enum: ['For Sale', 'For Rent'], 
        required: true 
    },
    sizePostfix: { 
        type: String, 
        enum: ['Marla', 'Kanal', 'Sq. Ft.', 'Sq. Yd.'], 
        default: 'Marla' 
    },
    status: { 
        type: String, 
        enum: ['Available', 'Sold', 'Pending'], 
        default: 'Available' 
    },

    images: [{ type: String }],

    utilities: {
        electricity: { type: Boolean, default: false },
        gas: { type: Boolean, default: false },
        water: { type: Boolean, default: false },
    },
    security: {
        cctv: { type: Boolean, default: false },
        guard: { type: Boolean, default: false },
        gatedCommunity: { type: Boolean, default: false },
    },
    extraFeatures: {
        gym: { type: Boolean, default: false },
        swimmingPool: { type: Boolean, default: false },
        garden: { type: Boolean, default: false },
        kidsPlayArea: { type: Boolean, default: false },
    },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    totalViews: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

export default mongoose.model('Property', propertySchema);
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false, default: null },
    firstName: { type: String, default: '' },
    lastName: { type: String, default: '' },
    phone: { type: String, default: '' },
    role: { 
        type: String, 
        enum: ['Buyer', 'Seller', 'Broker'], 
        default: 'Buyer' 
    },
    savedProp: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
    savedSearch: { type: Array, default: [] },
    profilePic: { type: String, default: '' },
    country: { type: String, default: '' },
    city: { type: String, default: '' },
    isAdmin: { type: Boolean, default: false },
    isContinueWithGoogle: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true, default: undefined },
    description: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.model('User', userSchema);  
import mongoose from "mongoose";
import User from "../models/Auth.js"
import Property from '../models/Property.js';
import PropertyView from '../models/PropertyView.js';
import { sendRes } from '../utils/responseHanlder.js';

export const createProperty = async (req, res) => {
    try {
        const { 
            title, desc, price, address, city, state, country, 
            bedrooms, bathrooms, phone, areaSize, parking, 
            propertyType, purpose, sizePostfix, status, 
            images, utilities, security, extraFeatures 
        } = req.body;

        if (!title || !price || !address || !city || !propertyType || !purpose) {
            return sendRes(res, 400, false, "Please provide all required fields (Title, Price, Address, City, Type, Purpose)");
        }

        const now = new Date();
        const day = now.getDate();
        const month = now.toLocaleString('en-US', { month: 'long' });
        const year = now.getFullYear();
        const formattedDate = `${day}-${month}-${year}`;

        const property = new Property({
            title,
            desc,
            price,
            address,
            city,
            state,
            country,
            phone,
            bedrooms: bedrooms || 0,
            bathrooms: bathrooms || 0,
            areaSize,
            parking: parking || 0,
            propertyType,
            purpose,
            sizePostfix,
            status: status || 'Available',
            images: images || [],
            utilities,
            security,
            extraFeatures,
            createdBy: req.user.id,
            createdAt: formattedDate
        });

        const savedProperty = await property.save();

        return sendRes(res, 201, true, "Property listed successfully!", savedProperty);

    } catch (error) {
        console.error("Error creating property:", error);
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const trackPropertyView = async (req, res) => {
    try {
        const { propertyId } = req.body; 
        const userId = req.user.id;

        if (!propertyId) {
            return sendRes(res, 400, false, "Property ID is required");
        }

        const alreadyViewed = await PropertyView.findOne({ propertyId, userId });

        if (alreadyViewed) {
            return sendRes(res, 200, true, "View already recorded");
        }

        const newView = new PropertyView({
            propertyId,
            userId
        });
        await newView.save();

        await Property.findByIdAndUpdate(propertyId, { 
            $inc: { totalViews: 1 } 
        });

        return sendRes(res, 200, true, "View counted successfully");

    } catch (error) {
        console.error("Error tracking view:", error);
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const verifyProperty = async (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return sendRes(res, 403, false, "Unauthorized access. You are not an admin");
        }

        const { propertyId, isVerified } = req.body;

        if (!propertyId || typeof isVerified !== 'boolean') {
            return sendRes(res, 400, false, "Property ID and verification status (true/false) are required");
        }

        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            { isVerified },
            { new: true }
        );

        if (!updatedProperty) {
            return sendRes(res, 404, false, "Property not found");
        }

        const message = isVerified 
            ? "Property has been verified successfully" 
            : "Property verification has been removed";

        return sendRes(res, 200, true, message, updatedProperty);

    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const featureProperty = async (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return sendRes(res, 403, false, "Unauthorized access. Only admins can feature properties");
        }

        const { propertyId, isFeatured } = req.body;

        if (!propertyId || typeof isFeatured !== 'boolean') {
            return sendRes(res, 400, false, "Property ID and featured status (true/false) are required");
        }

        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            { isFeatured },
            { new: true }
        );

        if (!updatedProperty) {
            return sendRes(res, 404, false, "Property not found");
        }

        const message = isFeatured 
            ? "Property has been featured successfully" 
            : "Property has been removed from featured list";

        return sendRes(res, 200, true, message, updatedProperty);

    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const editProperty = async (req, res) => {
    try {
        const { propertyId, ...updateData } = req.body;
        const userId = req.user.id;

        if (!propertyId) {
            return sendRes(res, 400, false, "Property ID is required to update");
        }

        const property = await Property.findById(propertyId);

        if (!property) {
            return sendRes(res, 404, false, "Property not found");
        }

        if (property.createdBy.toString() !== userId.toString()) {
            return sendRes(res, 403, false, "You are not authorized to edit this property");
        }

        const updatedProperty = await Property.findByIdAndUpdate(
            propertyId,
            { $set: updateData },
            { new: true, runValidators: true }
        );

        return sendRes(res, 200, true, "Property updated successfully", updatedProperty);

    } catch (error) {
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const deleteProperty = async (req, res) => {
    try {
        const { propertyId } = req.body;
        const userId = req.user.id;
        const isAdmin = req.user.isAdmin;

        if (!propertyId) {
            return sendRes(res, 400, false, "Property ID is required to delete");
        }

        const property = await Property.findById(propertyId);

        if (!property) {
            return sendRes(res, 404, false, "Property not found");
        }

        const isOwner = property.createdBy.toString() === userId.toString();

        if (!isOwner && !isAdmin) {
            return sendRes(res, 403, false, "You are not authorized to delete this property");
        }

        await Property.findByIdAndDelete(propertyId);

        await PropertyView.deleteMany({ propertyId });

        return sendRes(res, 200, true, "Property and all its view records deleted successfully");

    } catch (error) {
        console.error("Error deleting property:", error);
        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const getFilteredProperties = async (req, res) => {
    try {
        const { 
            page = 1, limit = 10, 
            city, country, minPrice, maxPrice, 
            bedrooms, bathrooms, minArea, maxArea, sizePostfix,
            propertyType, purpose,
            electricity, gas, water,
            guard, cctv, gatedCommunity,
            swimmingPool, gym, garden, kidsPlayArea
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Sirf verified properties dikhane ke liye initial query
        let query = { isVerified: true };

        if (city) query.city = { $regex: city, $options: 'i' };
        if (country) query.country = country;
        if (propertyType) query.propertyType = propertyType;
        if (purpose) query.purpose = purpose;
        if (sizePostfix) query.sizePostfix = sizePostfix;

        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        if (minArea || maxArea) {
            query.areaSize = {};
            if (minArea) query.areaSize.$gte = Number(minArea);
            if (maxArea) query.areaSize.$lte = Number(maxArea);
        }
        if (bedrooms) query.bedrooms = Number(bedrooms);
        if (bathrooms) query.bathrooms = Number(bathrooms);

        if (electricity === 'true') query['utilities.electricity'] = true;
        if (gas === 'true') query['utilities.gas'] = true;
        if (water === 'true') query['utilities.water'] = true;

        if (guard === 'true') query['security.guard'] = true;
        if (cctv === 'true') query['security.cctv'] = true;
        if (gatedCommunity === 'true') query['security.gatedCommunity'] = true;

        if (swimmingPool === 'true') query['extraFeatures.swimmingPool'] = true;
        if (gym === 'true') query['extraFeatures.gym'] = true;
        if (garden === 'true') query['extraFeatures.garden'] = true;
        if (kidsPlayArea === 'true') query['extraFeatures.kidsPlayArea'] = true;

        const properties = await Property.find(query)
            .select('title price address city bedrooms bathrooms areaSize sizePostfix images utilities security extraFeatures totalViews')
            .populate('createdBy', 'username profilePic')
            .sort({ _id: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const totalProperties = await Property.countDocuments(query);

        const result = {
            totalProperties,
            currentPage: Number(page),
            totalPages: Math.ceil(totalProperties / limit),
            properties
        };

        return sendRes(res, 200, true, "Filtered results fetched", result);

    } catch (error) {
        return sendRes(res, 500, false, "Filter Error", error.message);
    }
};

export const getSingleProperty = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return sendRes(res, 400, false, "Property ID is required");
        }

        const property = await Property.findById(id).populate('createdBy', 'username profilePic');

        if (!property) {
            return sendRes(res, 404, false, "Property not found");
        }

        return sendRes(res, 200, true, "Property details fetched successfully", property);

    } catch (error) {
        console.error("Error fetching single property:", error);
        
        if (error.kind === 'ObjectId') {
            return sendRes(res, 400, false, "Invalid Property ID format");
        }

        return sendRes(res, 500, false, "Internal Server Error", error.message);
    }
};

export const getUserProperties = async (req, res) => {
    try {
        // const { userId } = req.params;
        const userId = req.user.id;
        const { page = 1, limit = 10 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        let query = { createdBy: userId };

        const properties = await Property.find(query)
            .populate('createdBy', 'username profilePic')
            .sort({ _id: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const totalProperties = await Property.countDocuments(query);

        const result = {
            totalProperties,
            currentPage: Number(page),
            totalPages: Math.ceil(totalProperties / limit),
            properties
        };

        if (properties.length === 0) {
            return sendRes(res, 200, true, "No properties found for this user", result);
        }

        return sendRes(res, 200, true, "User properties fetched successfully", result);

    } catch (error) {
        return sendRes(res, 500, false, "Error fetching user properties", error.message);
    }
};

export const getAllPropertiesForAdmin = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Khali query {} ka matlab hai "Saara Data" utha lo bina kisi condition ke
        let query = {};

        const properties = await Property.find(query)
            .select('title price address city bedrooms bathrooms areaSize sizePostfix images utilities security extraFeatures totalViews isVerified isFeatured status createdAt')
            .populate('createdBy', 'username profilePic email') // Admin ke liye email bhi populate kar di hai
            .sort({ createdAt: -1 }) // Newest properties pehle aayengi
            .skip(skip)
            .limit(parseInt(limit));

        const totalProperties = await Property.countDocuments(query);

        const result = {
            totalProperties,
            currentPage: Number(page),
            totalPages: Math.ceil(totalProperties / limit),
            properties
        };

        return sendRes(res, 200, true, "All properties fetched for admin", result);

    } catch (error) {
        return sendRes(res, 500, false, "Admin Fetch Error", error.message);
    }
};

export const handleSaveProperty = async (req, res) => {
    try {
        const userId = req.user.id; 
        const { propertyId } = req.body;

        if (!propertyId) {
            return sendRes(res, 400, false, "Property ID is required");
        }

        if (!mongoose.Types.ObjectId.isValid(propertyId)) {
            return sendRes(res, 400, false, "Invalid Property ID format");
        }

        // 3. User ko find karein
        const user = await User.findById(userId);
        if (!user) {
            return sendRes(res, 404, false, "User not found");
        }

        const isAlreadySaved = user.savedProp.some(id => id.toString() === propertyId);

        if (isAlreadySaved) {
            return sendRes(res, 400, false, "Property already exists in your saved list");
        }
        
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $push: { savedProp: propertyId } },
            { new: true }
        ).select('-password'); 

        return sendRes(res, 200, true, "Property saved successfully", updatedUser);

    } catch (error) {
        return sendRes(res, 500, false, "Error saving property", error.message);
    }
};

export const  removeSavedProperty = async (req, res) => {
    try {
        const userId = req.user.id; 
        const { propertyId } = req.body; 
        
        if (!propertyId) {
            return sendRes(res, 400, false, "Property ID is required");
        }

        if (!mongoose.Types.ObjectId.isValid(propertyId)) {
            return sendRes(res, 400, false, "Invalid Property ID format");
        }

        const user = await User.findById(userId);
        if (!user) {
            return sendRes(res, 404, false, "User not found");
        }

        const isExist = user.savedProp.some(id => id.toString() === propertyId);

        if (!isExist) {
            return sendRes(res, 404, false, "Property not found in your saved list");
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $pull: { savedProp: propertyId } },
            { new: true }
        ).select('-password').populate('savedProp'); 

        return sendRes(res, 200, true, "Property removed from saved list", updatedUser);

    } catch (error) {
        return sendRes(res, 500, false, "Error removing property", error.message);
    }
};

export const getSavedProperties = async (req, res) => {
    try {
        const userId = req.user.id; 

        const user = await User.findById(userId)
            .select("savedProp")
            .populate({
                path: 'savedProp',
                select: 'images title description price areaSize city'
            });

        if (!user) {
            return sendRes(res, 404, false, "User not found");
        }

        return sendRes(res, 200, true, "Saved properties fetched", user.savedProp);

    } catch (error) {
        return sendRes(res, 500, false, "Error fetching saved properties", error.message);
    }
};

export const searchProperties = async (req, res) => {
    try {
        const userId = req.user.id;
const { search } = req.body;

let query = {
  isVerified: true
};

if (search) {
  const words = search.split(" ");

  query.$or = words.flatMap(word => ([
  { title: { $regex: word, $options: "i" } },
  { desc: { $regex: word, $options: "i" } },
  { city: { $regex: word, $options: "i" } },
  { state: { $regex: word, $options: "i" } },
  { country: { $regex: word, $options: "i" } },
  { address: { $regex: word, $options: "i" } }
]));
}

const properties = await Property.find(query)
  .select("title desc city country state address images");

if (userId) {
            const user = await User.findById(userId);
            if (user) {
                if (user.savedSearch.length >= 5) {
                    await User.findByIdAndUpdate(userId, { $pop: { savedSearch: -1 } });
                }
                await User.findByIdAndUpdate(userId, { 
                    $addToSet: { savedSearch: search } 
                });
            }
        }

        sendRes(res, 200, true, "data Fetched Successfully", properties)

    } catch (error) {
        return sendRes(res, 500, false, "Search Error", error.message);
    }
};

export const getFeaturedProperties = async (req, res)=> {
    try {
        const featuredProperties = await Property.find({ isFeatured: true })
        let msg = ""
        featureProperty.length <= 0 ? msg = "No Featured Properties Found" : msg = "get featured Properties Successfully"
        sendRes(res, 200, true, msg, featuredProperties)
    } catch (error) {
          return sendRes(res, 500, false, "Something Went Wrong", error.message);
    }
}
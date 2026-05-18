const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // Import bcrypt

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide a full name'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Please provide an email address'],
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: [true, 'Please provide a secure password'],
        minlength: [6, 'Password must be at least 6 characters long']
    },
    role: {
        type: String,
        enum: ['student', 'instructor'],
        default: 'student'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationToken: {
        type: String,
        default: null
    },
    verificationTokenExpires: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// 1. Pre-Save Hook: Automatically hash password before saving to MongoDB
// Pre-Save Hook: Automatically hash password before saving to MongoDB
UserSchema.pre('save', async function () {
    // Only hash the password if it has been modified (or is brand new)
    if (!this.isModified('password')) {
        return; // Just return out of the async function early instead of calling next()
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    } catch (err) {
        throw err; // Throw the error directly; Mongoose will catch it and bubble it up safely
    }
});
const User = mongoose.models.User || mongoose.model('User', UserSchema);
module.exports = User;
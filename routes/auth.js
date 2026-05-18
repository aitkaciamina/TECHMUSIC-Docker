const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// @route   POST /api/auth/register
// @desc    Register a new student or instructor
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // 1. Check if user already exists in the system
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'User already registered with this email' });
        }

        // 2. Create the user instance (pre-save hook will hash the password right here!)
        user = new User({
            name,
            email,
            password,
            role
        });

        await user.save();

        // 3. Generate a secure JSON Web Token (JWT) signature pass
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '30d' } // Session valid for 30 days
        );

        // 4. Respond with user profile details and the web token
        res.status(201).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server configuration/runtime failure' });
    }
});

module.exports = router;
import { NextResponse } from 'next/server';
import connectDB from '@/server';
import User from '@/models/User';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs'; // 1. Import bcryptjs directly into the route

export async function POST(request: Request) {
    try {
        // Core connection check
        await connectDB();

        const { email, password } = await request.json();

        // 2. Find user by email instance
        const user = await User.findOne({ email });
        if (!user) {
            return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
        }

        // 3. Prevent unverified users from logging in
        if (!user.isVerified) {
            return NextResponse.json({ message: 'Please verify your email address to unlock your session.' }, { status: 403 });
        }

        // 4. Compare passwords directly using bcrypt to bypass model caching quirks
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
        }

        // 5. Issue a secure JSON Web Token
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || 'fallback_secret',
            { expiresIn: '30d' }
        );

        return NextResponse.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        }, { status: 200 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Internal Server Error', error: error.message }, { status: 500 });
    }
}
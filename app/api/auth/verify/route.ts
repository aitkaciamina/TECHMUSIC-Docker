import { NextResponse } from 'next/server';
import connectDB from '@/server';
import User from '@/models/User';
import jwt from 'jsonwebtoken';

export async function POST(request: Request) {
    try {
        // 1. Fire up database connection link
        await connectDB();

        const { email, token } = await request.json();

        // 2. Locate the user candidate
        const user = await User.findOne({ email });
        if (!user) {
            return NextResponse.json({ message: 'User profile instance not found.' }, { status: 404 });
        }

        // 3. Verify if user is already verified
        if (user.isVerified) {
            return NextResponse.json({ message: 'Account is already active. Please log in.' }, { status: 400 });
        }

        // 4. Validate token match and time expiration bounds
        if (user.verificationToken !== token) {
            return NextResponse.json({ message: 'Invalid verification security token code.' }, { status: 400 });
        }

        if (new Date() > new Date(user.verificationTokenExpires)) {
            return NextResponse.json({ message: 'Security token has expired. Please register again.' }, { status: 400 });
        }

        // 5. Activate the account and clear temporary tokens
        user.isVerified = true;
        user.verificationToken = null;
        user.verificationTokenExpires = null;
        await user.save();

        // 6. Sign and issue the authenticated session JWT
        const sessionToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || 'fallback_secret',
            { expiresIn: '30d' }
        );

        return NextResponse.json({
            message: 'Identity verified successfully!',
            token: sessionToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        }, { status: 200 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Internal Server Verification Fault', error: error.message }, { status: 500 });
    }
}
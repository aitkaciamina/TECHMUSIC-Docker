import { NextResponse } from 'next/server';
import connectDB from '@/server';
import User from '@/models/User';
import { sendEmail } from '@/utils/sendEmail';

export async function POST(request: Request) {
    try {
        await connectDB();
        const { name, email, password, role } = await request.json();

        let user = await User.findOne({ email });
        if (user) {
            return NextResponse.json({ message: 'User already registered with this email' }, { status: 400 });
        }

        // 1. Generate a secure 6-digit verification string
        const verificationOTP = Math.floor(100000 + Math.random() * 900000).toString();
        const tokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // Token valid for 15 minutes

        user = new User({
            name,
            email,
            password,
            role,
            verificationToken: verificationOTP,
            verificationTokenExpires: tokenExpiry,
            isVerified: false 
        });

        await user.save();

        // 2. Compose the HTML email template
        const emailTemplate = `
            <div style="font-family: sans-serif; padding: 20px; background-color: #09090b; color: #ffffff; max-width: 500px; border-radius: 12px;">
                <h2 style="color: #a855f7;">🎓 Welcome to NEXUS_LEARN</h2>
                <p>Thank you for registering. Please use the verification security token below to unlock your academic dashboard profile:</p>
                <div style="background-color: #18181b; padding: 15px; border: 1px solid #27272a; border-radius: 8px; text-align: center; margin: 20px 0;">
                    <span style="font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #c084fc;">${verificationOTP}</span>
                </div>
                <p style="font-size: 11px; color: #71717a;">This token interface window closes in 15 minutes.</p>
            </div>
        `;

        // 3. Trigger email transmission
        await sendEmail({
            email: user.email,
            subject: '🔒 Verify Your NEXUS_LEARN Account Instance',
            message: emailTemplate
        });

        return NextResponse.json({
            message: 'Verification token successfully transmitted to inbox. Please verify your identity.'
        }, { status: 201 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Internal Server Error', error: error.message }, { status: 500 });
    }
}
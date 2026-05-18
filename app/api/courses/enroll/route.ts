import { NextResponse } from 'next/server';
import connectDB from '@/server';
import Course from '@/models/Course';
import jwt from 'jsonwebtoken';

export async function POST(request: Request) {
    try {
        await connectDB();

        // 1. Authenticate user access from request headers
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ message: 'Missing session authorization token key.' }, { status: 401 });
        }

        const token = authHeader.split(' ')[1];
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        
        if (decoded.role !== 'student') {
            return NextResponse.json({ message: 'Access denied. Student credentials required.' }, { status: 403 });
        }

        // 2. Extract target course parameters
        const { courseId } = await request.json();
        if (!courseId) {
            return NextResponse.json({ message: 'Course ID specification required.' }, { status: 400 });
        }

        // 3. Find the course profile
        const course = await Course.findById(courseId);
        if (!course) {
            return NextResponse.json({ message: 'Target course repository not found.' }, { status: 404 });
        }

        // 4. Check if student is already logged in the enrollment matrix
        if (course.enrolledStudents.includes(decoded.id)) {
            return NextResponse.json({ message: 'You are already enrolled in this course instance.' }, { status: 400 });
        }

        // 5. Atomic push operation: Add user ID into the document's array set
        course.enrolledStudents.push(decoded.id);
        await course.save();

        return NextResponse.json({
            message: `Successfully locked enrollment configuration for course: ${course.title}!`,
            courseId: course._id
        }, { status: 200 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Internal Enrollment Processor Fault.', error: error.message }, { status: 500 });
    }
}
import { NextResponse } from 'next/server';
import connectDB from '@/server';
import Course from '@/models/Course';
import jwt from 'jsonwebtoken';

// 1. GET: Fetch courses (Global catalog OR filtered by individual instructor)
export async function GET(request: Request) {
    try {
        await connectDB();

        // Parse query string parameters to check for specific instructor filtering
        const { searchParams } = new URL(request.url);
        const instructorId = searchParams.get('instructorId');

        const queryCondition = instructorId ? { instructor: instructorId } : {};

        const courses = await Course.find(queryCondition)
            .populate('instructor', 'name email')
            .sort({ createdAt: -1 });

        return NextResponse.json(courses, { status: 200 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Failed to fetch course records.', error: error.message }, { status: 500 });
    }
}

// 2. POST: Securely compile and write a brand new course to MongoDB
export async function POST(request: Request) {
    try {
        await connectDB();

        // Extract authorization token pass from incoming request headers
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ message: 'Missing session authorization token key.' }, { status: 401 });
        }

        const token = authHeader.split(' ')[1];
        
        // Decode token to verify user identity parameters
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        if (decoded.role !== 'instructor') {
            return NextResponse.json({ message: 'Access denied. Academic Instructor credentials required.' }, { status: 403 });
        }

        const { title, description, lessons } = await request.json();

        if (!title || !description) {
            return NextResponse.json({ message: 'Title and description configuration fields are mandatory.' }, { status: 400 });
        }

        // Initialize and commit new Course document mapping
        const newCourse = new Course({
            title,
            description,
            instructor: decoded.id, // Set author link directly from the secure token data
            lessons: lessons || []   // Expects an array layout of lessons
        });

        await newCourse.save();

        return NextResponse.json({
            message: 'Course configuration successfully committed to database cluster!',
            course: newCourse
        }, { status: 201 });

    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ message: 'Internal Server Error during course deployment.', error: error.message }, { status: 500 });
    }
}
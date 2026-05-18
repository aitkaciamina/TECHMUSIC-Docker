import { NextResponse } from 'next/server';
import connectDB from '@/server';
import Course from '@/models/Course';
import jwt from 'jsonwebtoken';

// 1. GET: Fetch a single course and POPULATE all enrolled students' profiles
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const { id } = await params;

        const course = await Course.findById(id)
            .populate('instructor', 'name email')
            .populate('enrolledStudents', 'name email createdAt'); // Pulls real student identities!

        if (!course) {
            return NextResponse.json({ message: 'Course not found.' }, { status: 404 });
        }

        return NextResponse.json(course, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ message: 'Error retrieving course profile.', error: error.message }, { status: 500 });
    }
}

// 2. PUT: Securely update course text parameters or inject/modify multi-media lessons
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const { id } = await params;

        // Verify session authorization identity
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ message: 'Unauthorized session.' }, { status: 401 });
        }

        const token = authHeader.split(' ')[1];
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

        // Locate course targets
        const course = await Course.findById(id);
        if (!course) {
            return NextResponse.json({ message: 'Course not found.' }, { status: 404 });
        }

        // Ownership Guard: Confirm this specific professor actually owns this course record
        if (course.instructor.toString() !== decoded.id) {
            return NextResponse.json({ message: 'Forbidden. You do not own this repository layout.' }, { status: 403 });
        }

        const { title, description, lessons } = await request.json();

        // Commit modifications updates
        if (title) course.title = title;
        if (description) course.description = description;
        if (lessons) course.lessons = lessons;

        await course.save();

        return NextResponse.json({
            message: 'Course configurations successfully updated across global vectors!',
            course
        }, { status: 200 });

    } catch (error: any) {
        return NextResponse.json({ message: 'Internal update operational fault.', error: error.message }, { status: 500 });
    }
   
}

// 3. DELETE: Securely purge a course record from the database cluster
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        await connectDB();
        const { id } = await params;

        // 1. Verify session authorization identity
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ message: 'Unauthorized session.' }, { status: 401 });
        }

        const token = authHeader.split(' ')[1];
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

        // 2. Locate the target course document
        const course = await Course.findById(id);
        if (!course) {
            return NextResponse.json({ message: 'Target course repository not found.' }, { status: 404 });
        }

        // 3. Ownership Guard: Ensure this professor is the actual author
        if (course.instructor.toString() !== decoded.id) {
            return NextResponse.json({ message: 'Forbidden. Ownership verification failed.' }, { status: 403 });
        }

        // 4. Fire the deletion hook sequence
        await Course.findByIdAndDelete(id);

        return NextResponse.json({
            message: 'Course architecture completely purged from the global cluster.'
        }, { status: 200 });

    } catch (error: any) {
        console.error("Deletion error:", error);
        return NextResponse.json({ message: 'Internal delete operational fault.', error: error.message }, { status: 500 });
    }
}
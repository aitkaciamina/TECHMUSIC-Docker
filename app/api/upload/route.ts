import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ message: 'No file detected in upload stream.' }, { status: 400 });
        }

        // Type safety: enforce PDF restrictions exclusively
        if (file.type !== 'application/pdf') {
            return NextResponse.json({ message: 'Invalid file format. Only PDF documents are authorized.' }, { status: 400 });
        }

        // Convert the file stream to a Node.js binary Buffer matrix
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // Define the local path workspace: root/public/uploads/
        const uploadDir = join(process.cwd(), 'public', 'uploads');
        
        // Auto-instantiate the directories if they do not exist
        if (!existsSync(uploadDir)) {
            await mkdir(uploadDir, { recursive: true });
        }

        // Sanitize the filename to prevent spaces or characters from breaking URLs
        const cleanFileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const filePath = join(uploadDir, cleanFileName);

        // Commit the buffer write sequence onto the disk array
        await writeFile(filePath, buffer);

        // Return the serverless static URL reference path
      //  const publicUrl = `/uploads/${cleanFileName}`;
        const publicUrl = `/api/uploads/${cleanFileName}`;
        return NextResponse.json({ 
            message: 'File uploaded successfully!', 
            url: publicUrl 
        }, { status: 200 });

    } catch (error: any) {
        console.error("Upload error:", error);
        return NextResponse.json({ message: 'Internal Server File Upload Fault', error: error.message }, { status: 500 });
    }
}
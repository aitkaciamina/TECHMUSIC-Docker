import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ filename: string }> }
) {
    try {
        const { filename } = await params;
        
        // Target path point on disk
        const filePath = join(process.cwd(), 'public', 'uploads', filename);

        // Security check: Verify file exists before reading
        if (!existsSync(filePath)) {
            return NextResponse.json({ message: 'Target asset profile not found on disk.' }, { status: 404 });
        }

        // Read the file buffer directly off the drive
        const fileBuffer = await readFile(filePath);

        // Serve the raw file binary stream with appropriate browser headers
        return new Response(fileBuffer, {
            headers: {
                'Content-Type': 'application/pdf',
                // 'inline' lets the browser render it natively; change to 'attachment' to force download
                'Content-Disposition': `inline; filename="${filename}"`,
            },
        });
    } catch (error: any) {
        return NextResponse.json({ message: 'File streaming error.', error: error.message }, { status: 500 });
    }
}
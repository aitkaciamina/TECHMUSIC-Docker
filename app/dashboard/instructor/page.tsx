"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Student { _id: string; name: string; email: string; createdAt: string; }
interface Lesson { title: string; content: string; videoUrl: string; imageUrl: string; pdfUrl: string; }
interface CourseObject { _id: string; title: string; description: string; lessons: Lesson[]; enrolledStudents: any[]; }

export default function InstructorDashboard() {
    const router = useRouter();
    const [instructorProfile, setInstructorProfile] = useState<{ id: string; name: string } | null>(null);
    
    // Core states
    const [myCourses, setMyCourses] = useState<CourseObject[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // View Routing Management States
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingCourse, setEditingCourse] = useState<CourseObject | null>(null); // Holds the course being managed

    // Forms Inputs States
    const [newCourseForm, setNewCourseForm] = useState({ title: '', description: '' });
    const [newLesson, setNewLesson] = useState({ title: '', content: '', videoUrl: '', imageUrl: '', pdfUrl: '' });

    const [uploadingPdf, setUploadingPdf] = useState(false); 

    useEffect(() => {
        const storedUser = localStorage.getItem('elearning_user');
        const token = localStorage.getItem('elearning_token');
        if (!storedUser || !token) { router.push('/'); return; }

        const user = JSON.parse(storedUser);
        if (user.role !== 'instructor') { router.push('/dashboard/student'); } 
        else { setInstructorProfile({ id: user.id, name: user.name }); fetchInstructorCourses(user.id); }
    }, [router]);

    const fetchInstructorCourses = async (id: string) => {
        try {
            const response = await fetch(`/api/courses?instructorId=${id}`);
            if (response.ok) { const data = await response.json(); setMyCourses(data); }
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    // Open detailed editor panel and fetch populated enrollment profiles
    const handleOpenManagePanel = async (courseId: string) => {
        setLoading(true);
        try {
            const response = await fetch(`/api/courses/${courseId}`);
            if (response.ok) {
                const data = await response.json();
                setEditingCourse(data);
            }
        } catch (err) { console.error(err); } finally { setLoading(false); }
    };

    const handleCreateCourse = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = localStorage.getItem('elearning_token');
        try {
            const response = await fetch('/api/courses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(newCourseForm)
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            setStatusMessage({ type: 'success', text: data.message });
            setNewCourseForm({ title: '', description: '' });
            setShowCreateForm(false);
            if (instructorProfile) fetchInstructorCourses(instructorProfile.id);
        } catch (error: any) { setStatusMessage({ type: 'error', text: error.message }); }
    };

    // Save completely modified course properties (Title, Description, Lessons array sets)
    const handleSaveCourseEdits = async (updatedCourse: CourseObject) => {
        const token = localStorage.getItem('elearning_token');
        try {
            const response = await fetch(`/api/courses/${updatedCourse._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(updatedCourse)
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message);

            setEditingCourse(data.course);
            setStatusMessage({ type: 'success', text: 'Course architectural changes synchronized!' });
            if (instructorProfile) fetchInstructorCourses(instructorProfile.id);
        } catch (error: any) { alert(error.message); }
    };


    // Asynchronous Course Purge Handler Subsystem
    const handleDeleteCourse = async (courseId: string) => {
        // Safe UX interruption prompt to prevent accidental misclicks
        const confirmPurge = confirm(" CRITICAL WARNING: Are you sure you want to completely delete this course configuration? This drops all enrolled students and destroys all lesson blocks permanently.");
        if (!confirmPurge) return;

        const token = localStorage.getItem('elearning_token');
        setLoading(true);

        try {
            const response = await fetch(`/api/courses/${courseId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Purge request initialization error.');
            }

            setStatusMessage({ type: 'success', text: data.message });
            
            // Re-sync local component state lists instantly
            if (instructorProfile) {
                fetchInstructorCourses(instructorProfile.id);
            }

        } catch (error: any) {
            setStatusMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    //  Asynchronous native file uploader handler
const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
        alert('Only PDF files can be processed through this upload channel.');
        e.target.value = ''; // Reset input element
        return;
    }

    setUploadingPdf(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Upload processing error.');
        }

        // Lock the generated public server path directly into your lesson model state
        setNewLesson(prev => ({ ...prev, pdfUrl: data.url }));
        alert('PDF uploaded successfully to local project node!');

    } catch (err: any) {
        alert(err.message);
    } finally {
        setUploadingPdf(false);
    }
    };
    // Push new multi-media lesson block to layout state array
    const handleAddLesson = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCourse) return;

        const updatedLessons = [...editingCourse.lessons, newLesson];
        const updatedCourse = { ...editingCourse, lessons: updatedLessons };
        
        handleSaveCourseEdits(updatedCourse);
        setNewLesson({ title: '', content: '', videoUrl: '', imageUrl: '', pdfUrl: '' }); // Clear input slots
    };

    //  Asynchronous Individual Syllabus Lesson Deletion Handler
    const handleDeleteLesson = (indexToRemove: number) => {
        if (!editingCourse) return;

        const confirmLessonDrop = confirm("⚠️ Are you sure you want to remove this lesson module from the syllabus? This will clear all attached text notes, videos, and uploaded PDF paths for this specific module.");
        if (!confirmLessonDrop) return;

        // Filter out the targeted lesson based on its array index position
        const updatedLessons = editingCourse.lessons.filter((_, idx) => idx !== indexToRemove);
        const updatedCourse = { ...editingCourse, lessons: updatedLessons };
        
        // Push the new layout payload straight to MongoDB via our existing PUT sync method
        handleSaveCourseEdits(updatedCourse);
    };

    const handleLogout = () => { localStorage.clear(); router.push('/'); };

    return (
        <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-indigo-500/30">
            <nav className="border-b border-zinc-900 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50 px-8 py-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <span className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">🎓 NEXUS_LEARN</span>
                    <span className="text-[10px] bg-indigo-950 border border-indigo-800 text-indigo-400 font-mono px-2.5 py-0.5 rounded-full uppercase tracking-wider">Instructor Portal</span>
                </div>
                <button onClick={handleLogout} className="text-xs font-semibold bg-zinc-900 border border-zinc-800 hover:border-rose-900 hover:text-rose-400 px-4 py-2 rounded-xl transition duration-200 cursor-pointer">Terminate Session</button>
            </nav>

            <main className="max-w-7xl mx-auto p-8 flex flex-col gap-6">
                {statusMessage && (
                    <div className={`p-4 rounded-xl text-xs font-semibold border ${statusMessage.type === 'success' ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-400' : 'bg-rose-950/40 border-rose-800/50 text-rose-400'}`}>
                        {statusMessage.text}
                    </div>
                )}

                {/* 🧩 PANELS CONDITIONAL INTERFACE LAYOUT RENDERER */}
                {editingCourse ? (
                    /* VIEW PHASE 2: ADVANCED INDIVIDUAL SYLLABUS MANAGEMENT CONTROL POD */
                    <div className="flex flex-col gap-6">
                        <button onClick={() => { setEditingCourse(null); setStatusMessage(null); }} className="text-xs font-bold text-zinc-400 hover:text-white w-fit flex items-center gap-1 bg-transparent border-0 cursor-pointer">← Return to Repositories List</button>
                        
                        <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-8 shadow-xl">
                            <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400">Active Architecture Management</span>
                            <h1 className="text-3xl font-black mt-1 text-white tracking-tight">{editingCourse.title}</h1>
                            <p className="text-zinc-400 text-sm mt-2 max-w-2xl leading-relaxed">{editingCourse.description}</p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Left Column: Manage Course Lessons & Append Multi-Media UI */}
                            <div className="lg:col-span-2 flex flex-col gap-6">
                                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col gap-4">
                                    <h3 className="text-base font-bold text-white">Append Multi-Media Lesson Blueprint</h3>
                                    <form onSubmit={handleAddLesson} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="md:col-span-2">
                                            <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Lesson Title</label>
                                            <input type="text" required value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="Lecture 01: Fixpoint Semantics Frameworks" />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Core Lesson Markdown Text Content</label>
                                            <textarea rows={3} value={newLesson.content} onChange={(e) => setNewLesson({ ...newLesson, content: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none" placeholder="Provide mathematical analysis documentation notes here..." />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Lecture Video URL (Stream Link)</label>
                                            <input type="url" value={newLesson.videoUrl} onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="https://youtube.com/watch?v=..." />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Diagram Image URL Vector</label>
                                            <input type="url" value={newLesson.imageUrl} onChange={(e) => setNewLesson({ ...newLesson, imageUrl: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500" placeholder="https://cloudinary.com/img/..." />
                                        </div>
                                        <div className="md:col-span-2 bg-zinc-950/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col gap-3">
    <div>
        <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">
            Lecture Reading Asset (Native PDF Upload)
        </label>
        <input 
            type="file" 
            accept=".pdf"
            onChange={handleFileChange}
            disabled={uploadingPdf}
            className="w-full text-xs text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-zinc-900 file:text-indigo-400 file:hover:bg-zinc-800/80 file:cursor-pointer cursor-pointer"
        />
    </div>
    
    {/* Optional status feedback text displays actual mapped paths or loading signs */}
    <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono">
        <span>Status: {uploadingPdf ? ' Processing Document Node...' : 'Ready'}</span>
        {newLesson.pdfUrl && <span className="text-emerald-400">✓ Cached: {newLesson.pdfUrl.split('_').slice(1).join('_')}</span>}
    </div>
</div>
                                        <button type="submit" className="md:col-span-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold py-3 rounded-xl transition mt-2 cursor-pointer">Inject Lesson Into Curriculum</button>
                                    </form>
                                </div>

                                {/* List of Already Compiled Lessons */}
                                <div className="flex flex-col gap-3">
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Compiled Course Curriculum Syllabus</h3>
                                    {editingCourse.lessons.length === 0 ? (
                                        <p className="text-xs text-zinc-500 italic">No structured lessons mapped into this stack matrix yet.</p>
                                    ) : (
                                        editingCourse.lessons.map((lesson, idx) => (
    <div key={idx} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-2 relative group overflow-hidden shadow-sm">
        
        {/* Header Block with Split Alignment */}
        <div className="flex justify-between items-start gap-4">
            <h4 className="text-sm font-bold text-zinc-200">Step {idx + 1}: {lesson.title}</h4>
            
            {/* Destructive Action Trigger Link */}
            <button 
                type="button"
                onClick={() => handleDeleteLesson(idx)}
                className="text-[11px] text-zinc-600 hover:text-rose-400 font-bold bg-transparent border-0 cursor-pointer transition-colors duration-150 py-0.5 px-1 rounded"
                title="Remove this lesson model block from the syllabus hierarchy"
            >
                 Remove Module
            </button>
        </div>

        {lesson.content && <p className="text-xs text-zinc-400 leading-relaxed max-w-xl Rats clear-both whitespace-pre-line">{lesson.content}</p>}
        
        {/* Clickable Media Links Row */}
        <div className="flex flex-wrap gap-2.5 mt-2 font-mono text-[10px]">
            {lesson.videoUrl && (
                <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-400 bg-cyan-950/40 border border-cyan-800/60 hover:bg-cyan-900/30 px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 no-underline">
                     Preview Video Lecture Link
                </a>
            )}
            {lesson.imageUrl && (
                <a href={lesson.imageUrl} target="_blank" rel="noopener noreferrer" className="text-amber-400 bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/30 px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 no-underline">
                     Preview Diagram Asset
                </a>
            )}
            {lesson.pdfUrl && (
                <a href={lesson.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-rose-400 bg-rose-950/40 border border-rose-800/60 hover:bg-rose-900/30 px-2.5 py-1 rounded-md font-bold transition flex items-center gap-1.5 no-underline">
                     Preview Document PDF
                </a>
            )}
        </div>
    </div>
))
                                    )}
                                </div>
                            </div>

                            {/* Right Column: View Live Enrolled Students Profile Node List */}
                            <div className="flex flex-col gap-4">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Enrolled Student Registry ({editingCourse.enrolledStudents?.length || 0})</h3>
                                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3 max-h-[500px] overflow-y-auto">
                                    {editingCourse.enrolledStudents?.length === 0 ? (
                                        <div className="text-center py-8 text-xs text-zinc-500 italic">Zero enrollment keys active for this cluster instance.</div>
                                    ) : (
                                        editingCourse.enrolledStudents?.map((student: any, idx: number) => {
                                            const isPopulated = typeof student === 'object' && student !== null;
                                            const studentId = isPopulated ? student._id : student;

                                            return (
                                                <div key={studentId || idx} className="border-b border-zinc-800/80 pb-3 last:border-0 last:pb-0 flex flex-col gap-0.5">
                                                    <span className="text-xs font-bold text-zinc-200 capitalize">
                                                        {isPopulated ? student.name : 'Syncing Node Data...'}
                                                    </span>
                                                    <span className="text-[11px] text-zinc-500 font-mono">
                                                        {isPopulated ? student.email : `UID: ${studentId}`}
                                                    </span>
                                                    {isPopulated && (
                                                        <span className="text-[9px] text-zinc-600 font-mono mt-1">
                                                            Joined Matrix: {new Date(student.createdAt).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* VIEW PHASE 1: PRIMARY LIST OF ALL FACULTY OWNED COURSES REPOSITORIES */
                    <>
                        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-indigo-950/20 border border-zinc-800/80 rounded-2xl p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl">
                            <div>
                                <h1 className="text-3xl font-extrabold tracking-tight">Welcome Back, Professor <span className="text-indigo-400 capitalize">{instructorProfile?.name || 'Faculty'}</span></h1>
                                <p className="text-zinc-400 text-sm mt-1">Deploy new structural course components, configure interactive lessons, and manage user enrollment keys.</p>
                            </div>
                            <button onClick={() => setShowCreateForm(!showCreateForm)} className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-bold text-sm shadow-lg transition active:scale-98 flex items-center gap-2 cursor-pointer">➕ Instantiate New Course</button>
                        </div>

                        {showCreateForm && (
                            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
                                <h3 className="text-base font-bold text-white mb-4">Course Architecture Specifications</h3>
                                <form onSubmit={handleCreateCourse} className="flex flex-col gap-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Course Syllabus Title</label>
                                        <input type="text" required value={newCourseForm.title} onChange={(e) => setNewCourseForm({ ...newCourseForm, title: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500" placeholder="Advanced Logic: Temporal Verification Models" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">Course Summary Parameters</label>
                                        <textarea required rows={3} value={newCourseForm.description} onChange={(e) => setNewCourseForm({ ...newCourseForm, description: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none" placeholder="Provide structural context detailing fixing algorithms, data pipelines, or syntax proofs..." />
                                    </div>
                                    <div className="flex justify-end gap-3">
                                        <button type="button" onClick={() => setShowCreateForm(false)} className="text-xs font-bold px-4 py-2 text-zinc-400 hover:text-white">Cancel Blueprint</button>
                                        <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-xs font-bold px-4 py-2 rounded-lg transition">Publish to Global Cluster</button>
                                    </div>
                                </form>
                            </div>
                        )}

                        <div className="flex flex-col gap-4 mt-2">
                            <h3 className="text-lg font-bold tracking-tight">My Active Academic Repositories</h3>
                            {loading ? (
                                <p className="text-xs font-mono text-zinc-500">Retrieving instructor data mappings...</p>
                            ) : myCourses.length === 0 ? (
                                <div className="bg-zinc-900/20 border border-zinc-800/60 rounded-xl p-16 text-center border-dashed flex flex-col items-center justify-center">
                                    <div className="text-4xl mb-3"></div>
                                    <h4 className="text-sm font-bold text-zinc-300">No active course profiles detected</h4>
                                    <p className="text-xs text-zinc-500 mt-1 max-w-sm">Click "Instantiate New Course" at the top to compile your first class architecture.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {myCourses.map((course) => (
                                        <div key={course._id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-700 transition duration-150 flex flex-col justify-between shadow-sm">
                                            <div>
                                                <h4 className="text-base font-bold text-white tracking-tight">{course.title}</h4>
                                                <p className="text-xs text-zinc-400 mt-2 line-clamp-3 leading-relaxed">{course.description}</p>
                                            </div>
                                            <div className="mt-6 pt-4 border-t border-zinc-800/60 flex flex-col sm:flex-row justify-between sm:items-center gap-3 text-xs text-zinc-500 font-mono">
    <span>{course.lessons?.length || 0} Compiled Lessons</span>
    <div className="flex items-center gap-4 self-end sm:self-auto">
        {/* Destructive Deletion Target Switch */}
        <button 
            onClick={() => handleDeleteCourse(course._id)}
            className="text-[11px] text-zinc-600 hover:text-rose-400 font-bold tracking-wide bg-transparent border-0 cursor-pointer transition-colors duration-150"
            title="Purge course from database node"
        >
             Drop Course
        </button>
        <button 
            onClick={() => handleOpenManagePanel(course._id)} 
            className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold tracking-wide bg-transparent border-0 cursor-pointer transition-colors duration-150"
        >
            Manage Curriculum & Registry →
        </button>
    </div>
</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
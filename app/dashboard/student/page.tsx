"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Lesson { title: string; content: string; videoUrl: string; imageUrl: string; pdfUrl: string; }
interface CourseObject {
    _id: string;
    title: string;
    description: string;
    instructor: { name: string; email: string };
    lessons: Lesson[];
    enrolledStudents: string[];
}

export default function StudentDashboard() {
    const router = useRouter();
    const [studentProfile, setStudentProfile] = useState<{ id: string; name: string } | null>(null);
    const [activeTab, setActiveTab] = useState<'overview' | 'catalog'>('overview');
    
    // Core Data States
    const [courses, setCourses] = useState<CourseObject[]>([]);
    const [loading, setLoading] = useState(true);
    const [enrollingId, setEnrollingId] = useState<string | null>(null);
    
    //  VIEW TRACKER STATE: Manages expanding a course curriculum module
    const [viewingCourse, setViewingCourse] = useState<CourseObject | null>(null);

    // 1. Session Guard Check & Core Data Bootstrapper
    useEffect(() => {
        const storedUser = localStorage.getItem('elearning_user');
        const token = localStorage.getItem('elearning_token');

        if (!storedUser || !token) {
            router.push('/');
            return;
        }

        const user = JSON.parse(storedUser);
        if (user.role !== 'student') {
            router.push('/dashboard/instructor');
        } else {
            setStudentProfile({ id: user.id, name: user.name });
            fetchGlobalCatalog();
        }
    }, [router]);

    // 2. Async Data Pipeline Fetcher
    const fetchGlobalCatalog = async () => {
        try {
            const response = await fetch('/api/courses');
            if (response.ok) {
                const data = await response.json();
                setCourses(data);
                
                // Keep expanded course views synchronized on catalog updates
                if (viewingCourse) {
                    const refreshedCourse = data.find((c: CourseObject) => c._id === viewingCourse._id);
                    if (refreshedCourse) setViewingCourse(refreshedCourse);
                }
            }
        } catch (err) {
            console.error("Error communicating with courses pipeline:", err);
        } finally {
            setLoading(false);
        }
    };

    // 3. Live Enrollment Request Subsystem Pipeline
    const handleEnroll = async (courseId: string) => {
        setEnrollingId(courseId);
        const token = localStorage.getItem('elearning_token');

        try {
            const response = await fetch('/api/courses/enroll', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ courseId })
            });

            const data = await response.json();
            if (!response.ok) { alert(data.message || 'Failed registration.'); return; }

            alert(data.message);
            await fetchGlobalCatalog(); 

        } catch (err) {
            console.error(err);
        } finally {
            setEnrollingId(null);
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        router.push('/');
    };

    // Filter calculations sets
    const enrolledCourses = courses.filter(c => studentProfile && c.enrolledStudents.includes(studentProfile.id));

    return (
        <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-purple-500/30">
            {/* Top Navigation Bar */}
            <nav className="border-b border-zinc-900 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50 px-8 py-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <span className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400">
                        🎓 NEXUS_LEARN
                    </span>
                    <span className="text-[10px] bg-purple-950 border border-purple-800 text-purple-400 font-mono px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        Student Node
                    </span>
                </div>
                <div className="flex items-center gap-6">
                    <button 
                        onClick={() => { setActiveTab('overview'); setViewingCourse(null); }}
                        className={`text-xs font-bold tracking-wide transition-colors bg-transparent border-0 cursor-pointer ${activeTab === 'overview' && !viewingCourse ? 'text-purple-400 underline underline-offset-8 decoration-2' : 'text-zinc-400 hover:text-white'}`}
                    >
                        My Overview
                    </button>
                    <button 
                        onClick={() => { setActiveTab('catalog'); setViewingCourse(null); }}
                        className={`text-xs font-bold tracking-wide transition-colors bg-transparent border-0 cursor-pointer ${activeTab === 'catalog' ? 'text-purple-400 underline underline-offset-8 decoration-2' : 'text-zinc-400 hover:text-white'}`}
                    >
                        Browse Catalog
                    </button>
                    <div className="h-4 w-[1px] bg-zinc-800" />
                    <button 
                        onClick={handleLogout}
                        className="text-xs font-semibold bg-zinc-900 border border-zinc-800 hover:border-rose-900 hover:text-rose-400 px-4 py-2 rounded-xl transition duration-200 cursor-pointer"
                    >
                        Terminate Session
                    </button>
                </div>
            </nav>

            {/* Main Portal Body Workspace */}
            <main className="max-w-7xl mx-auto p-8 flex flex-col gap-8">
                
                {/*  DYNAMIC WORKSPACE MATRIX MULTIPLEXER */}
                {viewingCourse ? (
                    /* SCREEN VIEW PHASE 3: INTERACTIVE EXPANDED MULTI-MEDIA LESSON VIEWER MODE */
                    <div className="flex flex-col gap-6 animate-in fade-in duration-150">
                        <button 
                            onClick={() => setViewingCourse(null)} 
                            className="text-xs font-bold text-zinc-400 hover:text-white w-fit flex items-center gap-1 bg-transparent border-0 cursor-pointer"
                        >
                            ← Return to Dashboard Overview
                        </button>

                        <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-8 shadow-xl">
                            <span className="text-[10px] font-mono tracking-widest text-purple-400 uppercase">Enrolled Course Node</span>
                            <h1 className="text-3xl font-black mt-1 text-white tracking-tight">{viewingCourse.title}</h1>
                            <p className="text-zinc-400 text-xs mt-1">Syllabus Orchestrated by: <span className="text-zinc-300 font-medium">{viewingCourse.instructor?.name}</span></p>
                            <p className="text-zinc-400 text-sm mt-4 max-w-2xl leading-relaxed">{viewingCourse.description}</p>
                        </div>

                        <div className="flex flex-col gap-4 mt-2">
                            <h3 className="text-base font-bold tracking-tight text-zinc-300">Available Curriculum Lessons</h3>
                            {viewingCourse.lessons.length === 0 ? (
                                <p className="text-xs text-zinc-500 italic font-mono">Instructor hasn't published structural modules to this curriculum tree yet.</p>
                            ) : (
                                viewingCourse.lessons.map((lesson, idx) => (
                                    <div key={idx} className="bg-zinc-900 border border-zinc-800/80 rounded-xl p-6 flex flex-col gap-3 shadow-sm">
                                        <h4 className="text-sm font-bold text-zinc-200">Module {idx + 1}: {lesson.title}</h4>
                                        {lesson.content && <p className="text-xs text-zinc-400 leading-relaxed max-w-3xl whitespace-pre-line">{lesson.content}</p>}
                                        
                                        {/*  CLICKABLE MULTI-MEDIA VECTOR ANCHOR CHIPS LINKED NATIVELY */}
                                        <div className="flex flex-wrap gap-3 mt-3">
                                            {lesson.videoUrl && (
                                                <a 
                                                    href={lesson.videoUrl} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer" 
                                                    className="text-cyan-400 bg-cyan-950/40 border border-cyan-800/60 hover:bg-cyan-900/30 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition duration-150 shadow-sm"
                                                >
                                                    <span>📹</span> Watch Video Lecture
                                                </a>
                                            )}
                                            {lesson.pdfUrl && (
                                                <a 
                                                    href={lesson.pdfUrl} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer" 
                                                    className="text-rose-400 bg-rose-950/40 border border-rose-800/60 hover:bg-rose-900/30 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition duration-150 shadow-sm"
                                                >
                                                    <span>📄</span> Open Lecture PDF Notes
                                                </a>
                                            )}
                                            {lesson.imageUrl && (
                                                <a 
                                                    href={lesson.imageUrl} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer" 
                                                    className="text-amber-400 bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/30 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition duration-150 shadow-sm"
                                                >
                                                    <span>🖼️</span> View Embedded Diagram
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                ) : activeTab === 'overview' ? (
                    /* SCREEN VIEW PHASE 1: MY DASHBOARD OVERVIEW */
                    <>
                        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-purple-950/10 border border-zinc-800/80 rounded-2xl p-8 relative overflow-hidden shadow-xl">
                            <h1 className="text-3xl font-extrabold tracking-tight">
                                Welcome Back, <span className="text-purple-400 capitalize">{studentProfile?.name || 'User'}</span>
                            </h1>
                            <p className="text-zinc-400 text-sm mt-2 max-w-xl">Your academic node is online. Check your enrollment targets or register for new database modules below.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6">
                                <div className="text-zinc-500 text-[11px] font-bold uppercase tracking-wider">Enrolled Modules</div>
                                <div className="text-3xl font-black mt-1 text-white">{enrolledCourses.length}</div>
                            </div>
                            <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6">
                                <div className="text-zinc-500 text-[11px] font-bold uppercase tracking-wider">Course Catalog Coverage</div>
                                <div className="text-3xl font-black mt-1 text-indigo-400">{courses.length} Available</div>
                            </div>
                            <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6">
                                <div className="text-zinc-500 text-[11px] font-bold uppercase tracking-wider">Verification State</div>
                                <div className="text-sm font-bold mt-3 text-emerald-400 flex items-center gap-1.5">🟢 Verified Secure Identity</div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 mt-2">
                            <h3 className="text-lg font-bold tracking-tight">My Active Learning Repositories</h3>
                            {enrolledCourses.length === 0 ? (
                                <div className="bg-zinc-900/20 border border-zinc-800/60 rounded-xl p-12 text-center flex flex-col items-center justify-center border-dashed">
                                    <div className="text-4xl mb-3">📦</div>
                                    <h4 className="text-sm font-bold text-zinc-300">No active course registrations</h4>
                                    <p className="text-xs text-zinc-500 mt-1 max-w-xs">You haven't locked in any courses yet. Toggle onto "Browse Catalog" at the top to enroll in a syllabus module sequence.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {enrolledCourses.map((course) => (
                                        <div key={course._id} className="bg-zinc-900 border border-zinc-800/80 rounded-xl p-6 flex flex-col justify-between hover:border-zinc-700 transition duration-150 shadow-sm">
                                            <div>
                                                <div className="text-[10px] uppercase font-mono tracking-widest text-purple-400 mb-1">Instructed by {course.instructor?.name}</div>
                                                <h4 className="text-base font-bold text-white tracking-tight">{course.title}</h4>
                                                <p className="text-xs text-zinc-400 mt-2 line-clamp-3 leading-relaxed">{course.description}</p>
                                            </div>
                                            <div className="mt-6 pt-4 border-t border-zinc-800/80 flex justify-between items-center">
                                                <span className="text-[11px] text-zinc-500 font-mono">{course.lessons?.length || 0} Syllabus Steps</span>
                                                {/*  TRIGGER VIEW MODE CLICK CLOSURE */}
                                                <button 
                                                    onClick={() => setViewingCourse(course)}
                                                    className="text-xs font-bold bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-purple-400 px-4 py-2 rounded-xl transition cursor-pointer"
                                                >
                                                    Enter Course Vault →
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    /* SCREEN VIEW PHASE 2: GLOBAL CATALOG SWITCH */
                    <div className="flex flex-col gap-4">
                        <h3 className="text-lg font-bold tracking-tight">Global Course Matrix Catalog</h3>
                        {loading ? (
                            <p className="text-xs text-zinc-500 font-mono">Syncing database entries...</p>
                        ) : courses.length === 0 ? (
                            <div className="bg-zinc-900/20 border border-zinc-800/60 rounded-xl p-12 text-center border-dashed">
                                <p className="text-xs text-zinc-500">The platform database contains zero course records right now.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {courses.map((course) => (
                                    <div key={course._id} className="bg-zinc-900 border border-zinc-800/80 rounded-xl p-6 flex flex-col justify-between hover:border-zinc-700 transition duration-150 relative shadow-sm">
                                        <div>
                                            <div className="text-[10px] uppercase font-mono tracking-widest text-purple-400 mb-1">By {course.instructor?.name || 'Academic Faculty'}</div>
                                            <h4 className="text-base font-bold text-white tracking-tight">{course.title}</h4>
                                            <p className="text-xs text-zinc-400 mt-2 line-clamp-3 leading-relaxed">{course.description}</p>
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-zinc-800/80 flex justify-between items-center">
                                            <span className="text-[11px] text-zinc-500 font-mono">{course.lessons?.length || 0} Syllabus Steps</span>
                                            <button 
                                                onClick={() => handleEnroll(course._id)}
                                                disabled={enrollingId !== null || !!(studentProfile && course.enrolledStudents.includes(studentProfile.id))}
                                                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition active:scale-95 ${
                                                    studentProfile && course.enrolledStudents.includes(studentProfile.id)
                                                        ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                                                        : 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                                                }`}
                                            >
                                                {enrollingId === course._id 
                                                    ? 'Syncing Set...' 
                                                    : (studentProfile && course.enrolledStudents.includes(studentProfile.id) ? '✓ Enrolled' : 'Enroll Instance')}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
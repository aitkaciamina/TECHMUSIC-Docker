const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Course title configuration required.'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Course payload description required.']
    },
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lessons: [{
        title: { type: String, required: true },
        content: { type: String, default: '' }, 
        videoUrl: { type: String, default: '' }, 
        imageUrl: { type: String, default: '' }, 
        pdfUrl: { type: String, default: '' }    
    }],
    enrolledStudents: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

if (mongoose.models.Course) {
    delete mongoose.models.Course;
}

const Course = mongoose.model('Course', CourseSchema);
module.exports = Course;
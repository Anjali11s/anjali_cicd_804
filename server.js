const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const AWS = require('aws-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

// AWS S3 Config (uses IAM Role automatically)
const s3 = new AWS.S3({
    region: process.env.AWS_REGION
});

const BUCKET_NAME = process.env.AWS_BUCKET_NAME;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Note Schema
const noteSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

const Note = mongoose.model('Note', noteSchema);



// ================= S3 FUNCTIONS =================

// Upload note to S3
async function uploadNoteToS3(note) {
    const params = {
        Bucket: BUCKET_NAME,
        Key: `notes/${note._id}.txt`,
        Body: `Title: ${note.title}\n\n${note.content}`,
        ContentType: 'text/plain'
    };

    await s3.putObject(params).promise();
    console.log(`✅ Note ${note._id} uploaded to S3`);
}

// Delete note from S3
async function deleteNoteFromS3(noteId) {
    const params = {
        Bucket: BUCKET_NAME,
        Key: `notes/${noteId}.txt`
    };

    await s3.deleteObject(params).promise();
    console.log(`🗑️ Note ${noteId} deleted from S3`);
}



// ================= ROUTES =================

// Get all notes
app.get('/api/notes', async (req, res) => {
    try {
        const notes = await Note.find().sort({ updatedAt: -1 });
        res.json(notes);
    } catch (error) {
        console.error('Error fetching notes:', error);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Create a new note
app.post('/api/notes', async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content are required' });
        }

        const note = new Note({ title, content });
        await note.save();

        // Upload to S3
        await uploadNoteToS3(note);

        res.status(201).json(note);
    } catch (error) {
        console.error('Error creating note:', error);
        res.status(500).json({ error: 'Failed to create note' });
    }
});

// Update a note
app.put('/api/notes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content are required' });
        }

        const note = await Note.findById(id);

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        note.title = title;
        note.content = content;
        note.updatedAt = Date.now();

        await note.save();

        // Update in S3
        await uploadNoteToS3(note);

        res.json(note);
    } catch (error) {
        console.error('Error updating note:', error);
        res.status(500).json({ error: 'Failed to update note' });
    }
});

// Delete a note
app.delete('/api/notes/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const note = await Note.findByIdAndDelete(id);

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        // Delete from S3
        await deleteNoteFromS3(id);

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting note:', error);
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

// Serves frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log('🚀 Server running...');
    console.log(`🌐 http://0.0.0.0:${PORT}`);
});

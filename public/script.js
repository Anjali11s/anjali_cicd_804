const API_URL = '/api/notes';

// DOM Elements
const notesContainer = document.getElementById('notes-container');
const noteTitleInput = document.getElementById('note-title');
const noteContentInput = document.getElementById('note-content');
const saveNoteBtn = document.getElementById('save-note-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const editorTitle = document.getElementById('editor-title');

// State
let editingNoteId = null;

// Fetch and display all notes
async function loadNotes() {
    try {
        const response = await fetch(API_URL);
        const notes = await response.json();
        displayNotes(notes);
    } catch (error) {
        console.error('Error loading notes:', error);
        showError('Failed to load notes. Please refresh the page.');
    }
}

// Display notes in the grid
function displayNotes(notes) {
    if (notes.length === 0) {
        notesContainer.innerHTML = `
            <div class="empty-state">
                <p>✨ No notes yet. Create your first note above!</p>
            </div>
        `;
        return;
    }
    
    notesContainer.innerHTML = notes.map(note => `
        <div class="note-card" data-id="${note._id}">
            <div class="note-title">${escapeHtml(note.title)}</div>
            <div class="note-content">${escapeHtml(note.content)}</div>
            <div class="note-date">
                Created: ${formatDate(note.createdAt)}
                ${note.updatedAt !== note.createdAt ? '<br>✏️ Edited: ' + formatDate(note.updatedAt) : ''}
            </div>
            <div class="note-actions">
                <button class="edit-btn" onclick="editNote('${note._id}')">✏️ Edit</button>
                <button class="delete-btn" onclick="deleteNote('${note._id}')">🗑️ Delete</button>
            </div>
        </div>
    `).join('');
}

// Helper function to escape HTML
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Save or update a note
async function saveNote() {
    const title = noteTitleInput.value.trim();
    const content = noteContentInput.value.trim();
    
    if (!title || !content) {
        alert('Please enter both a title and content for your note.');
        return;
    }
    
    try {
        let response;
        
        if (editingNoteId) {
            // Update existing note
            response = await fetch(`${API_URL}/${editingNoteId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title, content })
            });
            
            if (response.ok) {
                alert('Note updated successfully!');
                resetEditor();
            } else {
                throw new Error('Failed to update note');
            }
        } else {
            // Create new note
            response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title, content })
            });
            
            if (response.ok) {
                alert('Note created successfully!');
                clearInputs();
            } else {
                throw new Error('Failed to create note');
            }
        }
        
        if (response.ok) {
            loadNotes(); // Refresh the notes list
        }
    } catch (error) {
        console.error('Error saving note:', error);
        alert('Failed to save note. Please try again.');
    }
}

// Edit a note
window.editNote = async function(id) {
    try {
        const response = await fetch(API_URL);
        const notes = await response.json();
        const note = notes.find(n => n._id === id);
        
        if (note) {
            noteTitleInput.value = note.title;
            noteContentInput.value = note.content;
            editingNoteId = id;
            editorTitle.textContent = '✏️ Edit Note';
            saveNoteBtn.textContent = '📝 Update Note';
            cancelEditBtn.style.display = 'inline-block';
            
            // Scroll to editor
            document.querySelector('.note-editor').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading note for editing:', error);
        alert('Failed to load note for editing.');
    }
};

// Delete a note
window.deleteNote = async function(id) {
    if (confirm('Are you sure you want to delete this note?')) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                alert('Note deleted successfully!');
                loadNotes(); // Refresh the list
                
                // If we were editing this note, reset the editor
                if (editingNoteId === id) {
                    resetEditor();
                }
            } else {
                throw new Error('Failed to delete note');
            }
        } catch (error) {
            console.error('Error deleting note:', error);
            alert('Failed to delete note. Please try again.');
        }
    }
};

// Reset the editor
function resetEditor() {
    clearInputs();
    editingNoteId = null;
    editorTitle.textContent = 'Create New Note';
    saveNoteBtn.textContent = '💾 Save Note';
    cancelEditBtn.style.display = 'none';
}

// Clear input fields
function clearInputs() {
    noteTitleInput.value = '';
    noteContentInput.value = '';
}

// Event Listeners
saveNoteBtn.addEventListener('click', saveNote);
cancelEditBtn.addEventListener('click', resetEditor);

// Load notes when page loads
loadNotes();
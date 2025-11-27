// ============================================
// SMART TASK ANALYZER - MODERN SCRIPT.JS
// ============================================

// Global state
let tasks = [];
let currentStrategy = 'smart';
let currentView = 'list';
let taskIdCounter = 1;

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    attachEventListeners();
    updateStats();
    setTodayAsMinDate();
});

function initializeApp() {
    // Load tasks from localStorage if available
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) {
        try {
            tasks = JSON.parse(savedTasks);
            taskIdCounter = tasks.length > 0 ? Math.max(...tasks.map(t => parseInt(t.id))) + 1 : 1;
            updateStats();
        } catch (e) {
            console.error('Failed to load saved tasks:', e);
        }
    }
}

function setTodayAsMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('due_date').setAttribute('min', today);
    document.getElementById('due_date').value = today;
}

// ===== EVENT LISTENERS =====
function attachEventListeners() {
    // Form submission
    document.getElementById('taskForm').addEventListener('submit', handleAddTask);
    
    // Import button
    document.getElementById('importBtn').addEventListener('click', handleBulkImport);
    
    // Analyze button
    document.getElementById('analyzeBtn').addEventListener('click', handleAnalyze);
    
    // Export button
    document.getElementById('exportBtn').addEventListener('click', handleExport);
    
    // Clear button
    document.getElementById('clearBtn').addEventListener('click', handleClearAll);
    
    // Importance slider
    const importanceSlider = document.getElementById('importance');
    importanceSlider.addEventListener('input', (e) => {
        document.getElementById('importanceValue').textContent = e.target.value;
    });
    
    // Strategy cards
    document.querySelectorAll('.strategy-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.strategy-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            currentStrategy = card.dataset.strategy;
        });
    });
    
    // View toggle
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentView = btn.dataset.view;
            
            const resultsContainer = document.getElementById('results');
            if (currentView === 'grid') {
                resultsContainer.style.display = 'grid';
                resultsContainer.style.gridTemplateColumns = 'repeat(auto-fill, minmax(300px, 1fr))';
            } else {
                resultsContainer.style.display = 'flex';
                resultsContainer.style.flexDirection = 'column';
            }
        });
    });
}

// ===== ADD TASK =====
function handleAddTask(e) {
    e.preventDefault();
    clearError();

    const title = document.getElementById('title').value.trim();
    const dueDate = document.getElementById('due_date').value;
    const hours = parseFloat(document.getElementById('hours').value) || 1;
    const importance = parseInt(document.getElementById('importance').value);
    const dependencies = document.getElementById('dependencies').value
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);
    const tags = document.getElementById('tags').value
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);

    if (!title) {
        return showError('Task title is required');
    }

    if (!dueDate) {
        return showError('Due date is required');
    }

    const newTask = {
        id: String(taskIdCounter++),
        title,
        due_date: dueDate,
        estimated_hours: hours,
        importance,
        dependencies,
        tags,
        status: 'pending',
        created_at: new Date().toISOString()
    };

    tasks.push(newTask);
    saveTasks();
    updateStats();
    
    // Reset form
    document.getElementById('taskForm').reset();
    document.getElementById('importanceValue').textContent = '5';
    setTodayAsMinDate();
    
    showSuccess(`Task "${title}" added successfully!`);
}

// ===== BULK IMPORT =====
function handleBulkImport() {
    clearError();
    
    const jsonInput = document.getElementById('jsonInput').value.trim();
    
    if (!jsonInput) {
        return showError('Please paste JSON data to import');
    }

    try {
        const importedTasks = JSON.parse(jsonInput);
        
        if (!Array.isArray(importedTasks)) {
            throw new Error('JSON must be an array of tasks');
        }

        // Validate and add IDs to imported tasks
        importedTasks.forEach((task, index) => {
            if (!task.title || !task.due_date) {
                throw new Error(`Task at index ${index} is missing required fields`);
            }
            
            task.id = String(taskIdCounter++);
            task.status = task.status || 'pending';
            task.estimated_hours = task.estimated_hours || 1;
            task.importance = task.importance || 5;
            task.dependencies = task.dependencies || [];
            task.tags = task.tags || [];
            task.created_at = task.created_at || new Date().toISOString();
        });

        tasks.push(...importedTasks);
        saveTasks();
        updateStats();
        
        document.getElementById('jsonInput').value = '';
        showSuccess(`Successfully imported ${importedTasks.length} tasks!`);
        
    } catch (e) {
        showError(`Import failed: ${e.message}`);
    }
}

// ===== ANALYZE TASKS =====
async function handleAnalyze() {
    clearError();
    
    if (tasks.length === 0) {
        return showError('No tasks to analyze. Please add tasks first.');
    }

    // Show loading state
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('analyzeBtn').disabled = true;

    try {
        // Simulate API call with local analysis
        // Replace this with actual API call when backend is ready
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const analyzedTasks = analyzeTasksLocally(tasks, currentStrategy);
        
        // Hide loading
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('analyzeBtn').disabled = false;
        
        // Show results
        renderResults(analyzedTasks);
        
    } catch (e) {
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('analyzeBtn').disabled = false;
        showError(`Analysis failed: ${e.message}`);
    }
}

// ===== LOCAL ANALYSIS ALGORITHM =====
function analyzeTasksLocally(taskList, strategy) {
    const now = new Date();
    
    // Calculate scores for each task
    const scoredTasks = taskList.map(task => {
        const dueDate = new Date(task.due_date);
        const daysUntilDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
        
        // Urgency score (0-10, higher is more urgent)
        let urgencyScore = 10;
        if (daysUntilDue > 30) urgencyScore = 2;
        else if (daysUntilDue > 14) urgencyScore = 4;
        else if (daysUntilDue > 7) urgencyScore = 6;
        else if (daysUntilDue > 3) urgencyScore = 8;
        else if (daysUntilDue > 0) urgencyScore = 10;
        else urgencyScore = 10; // Overdue
        
        // Effort score (0-10, lower effort = higher score)
        const effortScore = Math.max(0, 10 - (task.estimated_hours / 2));
        
        // Importance score (already 1-10)
        const importanceScore = task.importance;
        
        // Calculate final score based on strategy
        let finalScore = 0;
        let explanation = '';
        
        switch (strategy) {
            case 'smart':
                finalScore = (urgencyScore * 0.3) + (importanceScore * 0.4) + (effortScore * 0.3);
                explanation = 'Balanced prioritization considering urgency, importance, and effort';
                break;
            case 'fastest':
                finalScore = (effortScore * 0.7) + (importanceScore * 0.3);
                explanation = 'Prioritized for quick wins with minimal effort';
                break;
            case 'impact':
                finalScore = (importanceScore * 0.7) + (urgencyScore * 0.3);
                explanation = 'Prioritized for maximum impact and importance';
                break;
            case 'deadline':
                finalScore = (urgencyScore * 0.8) + (importanceScore * 0.2);
                explanation = 'Prioritized strictly by deadline urgency';
                break;
        }
        
        // Determine priority level
        let priority = 'low';
        if (finalScore >= 8) priority = 'critical';
        else if (finalScore >= 6) priority = 'high';
        else if (finalScore >= 4) priority = 'medium';
        
        return {
            ...task,
            score: finalScore.toFixed(2),
            priority,
            urgency: urgencyScore.toFixed(1),
            effort: effortScore.toFixed(1),
            explanation,
            daysUntilDue
        };
    });
    
    // Sort by score (highest first)
    scoredTasks.sort((a, b) => parseFloat(b.score) - parseFloat(a.score));
    
    return scoredTasks;
}

// ===== RENDER RESULTS =====
function renderResults(analyzedTasks) {
    const resultsSection = document.getElementById('resultsSection');
    const resultsContainer = document.getElementById('results');
    
    resultsSection.classList.remove('hidden');
    resultsContainer.innerHTML = '';
    
    if (analyzedTasks.length === 0) {
        resultsContainer.innerHTML = '<p class="text-center" style="color: var(--text-muted);">No tasks to display</p>';
        return;
    }
    
    analyzedTasks.forEach((task, index) => {
        const taskCard = createTaskCard(task, index + 1);
        resultsContainer.appendChild(taskCard);
    });
}

function createTaskCard(task, rank) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.dataset.taskId = task.id;
    
    // Set border color based on priority
    const priorityColors = {
        critical: '#ef4444',
        high: '#f59e0b',
        medium: '#3b82f6',
        low: '#6b7280'
    };
    card.style.borderLeftColor = priorityColors[task.priority] || '#6366f1';
    
    // Format due date
    const dueDate = new Date(task.due_date);
    const formattedDate = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    // Determine urgency label
    let urgencyLabel = 'On Track';
    let urgencyClass = 'success';
    if (task.daysUntilDue < 0) {
        urgencyLabel = 'Overdue';
        urgencyClass = 'danger';
    } else if (task.daysUntilDue <= 1) {
        urgencyLabel = 'Due Today';
        urgencyClass = 'danger';
    } else if (task.daysUntilDue <= 3) {
        urgencyLabel = 'Due Soon';
        urgencyClass = 'warning';
    }
    
    card.innerHTML = `
        <div class="task-header">
            <div class="task-rank">
                <div class="rank-badge">#${rank}</div>
                <h3 class="task-title-text">${escapeHtml(task.title)}</h3>
            </div>
            <div class="task-actions">
                <button class="action-btn" onclick="editTask('${task.id}')" title="Edit">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="action-btn" onclick="deleteTask('${task.id}')" title="Delete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                    </svg>
                </button>
                <button class="action-btn" onclick="completeTask('${task.id}')" title="Mark Complete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </button>
            </div>
        </div>
        
        <div class="task-meta">
            <div class="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                ${formattedDate}
            </div>
            <div class="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                ${task.estimated_hours}h
            </div>
            <div class="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span style="color: var(--${urgencyClass})">${urgencyLabel}</span>
            </div>
            <div class="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                Priority: ${task.priority.toUpperCase()}
            </div>
        </div>
        
        ${task.explanation ? `<p style="font-size: 0.875rem; color: var(--text-muted); margin: var(--spacing-sm) 0;">${escapeHtml(task.explanation)}</p>` : ''}
        
        <div class="task-score">
            <div class="score-bar">
                <span class="score-label">Overall Score</span>
                <div class="score-progress">
                    <div class="score-fill" style="width: ${(parseFloat(task.score) / 10) * 100}%"></div>
                </div>
                <span class="score-value">${task.score}/10</span>
            </div>
            
            <div class="score-bar">
                <span class="score-label">Urgency</span>
                <div class="score-progress">
                    <div class="score-fill" style="width: ${(parseFloat(task.urgency) / 10) * 100}%"></div>
                </div>
                <span class="score-value">${task.urgency}/10</span>
            </div>
            
            <div class="score-bar">
                <span class="score-label">Importance</span>
                <div class="score-progress">
                    <div class="score-fill" style="width: ${(task.importance / 10) * 100}%"></div>
                </div>
                <span class="score-value">${task.importance}/10</span>
            </div>
            
            <div class="score-bar">
                <span class="score-label">Effort Score</span>
                <div class="score-progress">
                    <div class="score-fill" style="width: ${(parseFloat(task.effort) / 10) * 100}%"></div>
                </div>
                <span class="score-value">${task.effort}/10</span>
            </div>
        </div>
        
        ${task.tags && task.tags.length > 0 ? `
            <div class="task-tags">
                ${task.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
        ` : ''}
        
        ${task.dependencies && task.dependencies.length > 0 ? `
            <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: var(--spacing-sm);">
                <strong>Dependencies:</strong> ${task.dependencies.join(', ')}
            </p>
        ` : ''}
    `;
    
    return card;
}

// ===== TASK ACTIONS =====
function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // Fill form with task data
    document.getElementById('title').value = task.title;
    document.getElementById('due_date').value = task.due_date;
    document.getElementById('hours').value = task.estimated_hours;
    document.getElementById('importance').value = task.importance;
    document.getElementById('importanceValue').textContent = task.importance;
    document.getElementById('dependencies').value = task.dependencies.join(', ');
    document.getElementById('tags').value = (task.tags || []).join(', ');
    
    // Remove the task and let user re-add it
    deleteTask(taskId, false);
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showSuccess('Task loaded for editing. Make changes and click "Add Task"');
}

function deleteTask(taskId, showMessage = true) {
    tasks = tasks.filter(t => t.id !== taskId);
    saveTasks();
    updateStats();
    
    // Remove from DOM
    const card = document.querySelector(`[data-task-id="${taskId}"]`);
    if (card) {
        card.style.transition = 'all 0.3s ease';
        card.style.opacity = '0';
        card.style.transform = 'translateX(-20px)';
        setTimeout(() => card.remove(), 300);
    }
    
    if (showMessage) {
        showSuccess('Task deleted successfully');
    }
}

function completeTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    task.status = 'completed';
    task.completed_at = new Date().toISOString();
    
    saveTasks();
    updateStats();
    
    const card = document.querySelector(`[data-task-id="${taskId}"]`);
    if (card) {
        card.style.opacity = '0.5';
        card.style.textDecoration = 'line-through';
    }
    
    showSuccess(`Task "${task.title}" marked as complete!`);
    
    // Optionally remove completed tasks after a delay
    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        updateStats();
        if (card) card.remove();
    }, 2000);
}

// ===== EXPORT & CLEAR =====
function handleExport() {
    if (tasks.length === 0) {
        return showError('No tasks to export');
    }
    
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `tasks_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    showSuccess('Tasks exported successfully!');
}

function handleClearAll() {
    if (tasks.length === 0) {
        return showError('No tasks to clear');
    }
    
    if (confirm(`Are you sure you want to delete all ${tasks.length} tasks? This cannot be undone.`)) {
        tasks = [];
        taskIdCounter = 1;
        saveTasks();
        updateStats();
        
        document.getElementById('results').innerHTML = '';
        document.getElementById('resultsSection').classList.add('hidden');
        
        showSuccess('All tasks cleared successfully');
    }
}

// ===== STATISTICS =====
function updateStats() {
    const total = tasks.length;
    const pending = tasks.filter(t => t.status !== 'completed').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const totalHours = tasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
    
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statPending').textContent = pending;
    document.getElementById('statCompleted').textContent = completed;
    document.getElementById('statHours').textContent = `${totalHours.toFixed(1)}h`;
}

// ===== STORAGE =====
function saveTasks() {
    try {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    } catch (e) {
        console.error('Failed to save tasks:', e);
    }
}

// ===== NOTIFICATIONS =====
function showError(message) {
    const errorBox = document.getElementById('errorBox');
    errorBox.innerHTML = `
        <svg style="width: 20px; height: 20px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
        <span>${escapeHtml(message)}</span>
    `;
    errorBox.classList.remove('hidden');
    
    // Auto-hide after 5 seconds
    setTimeout(() => errorBox.classList.add('hidden'), 5000);
}

function showSuccess(message) {
    // Create temporary success alert
    const alert = document.createElement('div');
    alert.className = 'alert alert-success';
    alert.innerHTML = `
        <svg style="width: 20px; height: 20px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <span>${escapeHtml(message)}</span>
    `;
    
    const errorBox = document.getElementById('errorBox');
    errorBox.parentNode.insertBefore(alert, errorBox);
    
    setTimeout(() => alert.remove(), 3000);
}

function clearError() {
    document.getElementById('errorBox').classList.add('hidden');
}

// ===== UTILITIES =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make functions globally accessible
window.editTask = editTask;
window.deleteTask = deleteTask;
window.completeTask = completeTask;
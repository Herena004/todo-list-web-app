class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.filter = 'all';
        this.editingId = null;
        
        this.elements = {
            input: document.getElementById('taskInput'),
            addBtn: document.getElementById('addBtn'),
            taskList: document.getElementById('taskList'),
            emptyState: document.getElementById('emptyState'),
            dateDisplay: document.getElementById('dateDisplay'),
            toast: document.getElementById('toast'),
            counts: {
                all: document.getElementById('countAll'),
                active: document.getElementById('countActive'),
                completed: document.getElementById('countCompleted')
            }
        };

        this.init();
    }

    init() {
        this.updateDate();
        this.bindEvents();
        this.render();
    }

    updateDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        this.elements.dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);
    }

    bindEvents() {
        // Add task
        this.elements.addBtn.addEventListener('click', () => this.addTask());
        this.elements.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.filter = e.currentTarget.dataset.filter;
                this.render();
            });
        });

        // Global click to handle editing
        document.addEventListener('click', (e) => {
            if (!e.target.classList.contains('task-text') && this.editingId) {
                this.finishEditing();
            }
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    addTask() {
        const text = this.elements.input.value.trim();
        if (!text) {
            this.showToast('Please enter a task');
            return;
        }

        const task = {
            id: this.generateId(),
            text: text,
            completed: false,
            createdAt: Date.now()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.elements.input.value = '';
        this.elements.input.focus();
        this.render();
        this.showToast('Task added');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
            this.showToast(task.completed ? 'Task completed' : 'Task reactivated');
        }
    }

    deleteTask(id) {
        const item = document.querySelector(`[data-id="${id}"]`);
        if (item) {
            item.classList.add('removing');
            setTimeout(() => {
                this.tasks = this.tasks.filter(t => t.id !== id);
                this.saveTasks();
                this.render();
                this.showToast('Task deleted');
            }, 300);
        }
    }

    startEditing(id) {
        this.editingId = id;
        const task = this.tasks.find(t => t.id === id);
        const span = document.querySelector(`[data-id="${id}"] .task-text`);
        
        span.contentEditable = true;
        span.focus();
        
        // Place cursor at end
        const range = document.createRange();
        range.selectNodeContents(span);
        range.collapse(false);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);

        const finishEdit = () => {
            const newText = span.textContent.trim();
            if (newText && newText !== task.text) {
                task.text = newText;
                this.saveTasks();
                this.showToast('Task updated');
            } else if (!newText) {
                span.textContent = task.text;
            }
            this.finishEditing();
        };

        span.onblur = finishEdit;
        span.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                finishEdit();
            }
            if (e.key === 'Escape') {
                span.textContent = task.text;
                this.finishEditing();
            }
        };
    }

    finishEditing() {
        if (!this.editingId) return;
        const span = document.querySelector(`[data-id="${this.editingId}"] .task-text`);
        if (span) {
            span.contentEditable = false;
            span.onblur = null;
            span.onkeydown = null;
        }
        this.editingId = null;
    }

    getFilteredTasks() {
        switch (this.filter) {
            case 'active': return this.tasks.filter(t => !t.completed);
            case 'completed': return this.tasks.filter(t => t.completed);
            default: return this.tasks;
        }
    }

    updateCounters() {
        this.elements.counts.all.textContent = this.tasks.length;
        this.elements.counts.active.textContent = this.tasks.filter(t => !t.completed).length;
        this.elements.counts.completed.textContent = this.tasks.filter(t => t.completed).length;
    }

    render() {
        const filtered = this.getFilteredTasks();
        this.updateCounters();

        // Toggle empty state
        if (filtered.length === 0) {
            this.elements.taskList.style.display = 'none';
            this.elements.emptyState.style.display = 'block';
            
            // Update empty message based on filter
            const emptyText = this.elements.emptyState.querySelector('p');
            const emptySub = this.elements.emptyState.querySelector('span');
            
            if (this.filter === 'completed') {
                emptyText.textContent = 'No completed tasks';
                emptySub.textContent = 'Finish some tasks to see them here';
            } else if (this.filter === 'active') {
                emptyText.textContent = 'No active tasks';
                emptySub.textContent = 'All tasks are completed!';
            } else {
                emptyText.textContent = 'No tasks yet';
                emptySub.textContent = 'Add a task to get started';
            }
        } else {
            this.elements.taskList.style.display = 'flex';
            this.elements.emptyState.style.display = 'none';
        }

        // Render tasks
        this.elements.taskList.innerHTML = filtered.map(task => `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="checkbox-wrapper">
                    <div class="task-checkbox" onclick="taskManager.toggleTask('${task.id}')">
                        <svg class="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                            <polyline points="20 6 9 17 4 12"/>
                        </svg>
                    </div>
                </div>
                <span class="task-text" ondblclick="taskManager.startEditing('${task.id}')">${this.escapeHtml(task.text)}</span>
                <button class="delete-btn" onclick="taskManager.deleteTask('${task.id}')" aria-label="Delete task">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </li>
        `).join('');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message) {
        const toast = this.elements.toast;
        toast.textContent = message;
        toast.classList.add('show');
        
        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

    saveTasks() {
        localStorage.setItem('taskflow_tasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        try {
            const stored = localStorage.getItem('taskflow_tasks');
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    }
}

// Initialize
const taskManager = new TaskManager();
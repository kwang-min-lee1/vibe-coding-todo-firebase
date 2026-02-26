import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { getDatabase, ref, push, onValue, update, remove, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyBgAxKa1T5ePKO7tToa9A1xpiLzcM3y5EA",
    authDomain: "todo-backend-c59df.firebaseapp.com",
    projectId: "todo-backend-c59df",
    storageBucket: "todo-backend-c59df.firebasestorage.app",
    messagingSenderId: "418667248782",
    appId: "1:418667248782:web:196b9c61d00721ef835ddf",
    databaseURL: "https://todo-backend-c59df-default-rtdb.firebaseio.com",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const todosRef = ref(db, 'todos');

class TodoApp {
    constructor() {
        this.todos = [];
        this.todoInput = document.getElementById('todoInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.totalCount = document.getElementById('totalCount');
        this.completedCount = document.getElementById('completedCount');
        
        this.init();
    }
    
    init() {
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });
        
        this.listenToTodos();
    }
    
    /** Realtime Database 실시간 감지 */
    listenToTodos() {
        onValue(todosRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                this.todos = Object.entries(data).map(([id, item]) => ({
                    id,
                    ...item
                })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            } else {
                this.todos = [];
            }
            this.render();
        });
    }
    
    /** Realtime Database에 할일 추가 */
    async addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) return;
        
        const addBtn = this.addBtn;
        const originalText = addBtn.textContent;
        addBtn.disabled = true;
        addBtn.textContent = '추가 중...';
        
        try {
            await push(todosRef, {
                text: text,
                completed: false,
                createdAt: serverTimestamp()
            });
            this.todoInput.value = '';
            this.todoInput.focus();
        } catch (error) {
            console.error('할일 추가 실패:', error);
            alert('할일 추가에 실패했습니다. Realtime Database 연결을 확인해주세요.');
        } finally {
            addBtn.disabled = false;
            addBtn.textContent = originalText;
        }
    }
    
    async deleteTodo(id) {
        try {
            await remove(ref(db, `todos/${id}`));
        } catch (error) {
            console.error('할일 삭제 실패:', error);
        }
    }
    
    async toggleTodo(id) {
        const todo = this.todos.find(todo => todo.id === id);
        if (todo) {
            try {
                await update(ref(db, `todos/${id}`), {
                    completed: !todo.completed
                });
            } catch (error) {
                console.error('할일 상태 변경 실패:', error);
            }
        }
    }
    
    startEdit(id) {
        this.render(id);
    }
    
    async saveEdit(id, newText) {
        const text = newText.trim();
        if (!text) return;
        
        try {
            await update(ref(db, `todos/${id}`), {
                text: text
            });
        } catch (error) {
            console.error('할일 수정 실패:', error);
        }
    }
    
    cancelEdit() {
        this.render();
    }
    
    updateStats() {
        const total = this.todos.length;
        const completed = this.todos.filter(todo => todo.completed).length;
        this.totalCount.textContent = `총 ${total}개`;
        this.completedCount.textContent = `완료 ${completed}개`;
    }
    
    render(editingId = null) {
        this.todoList.innerHTML = '';
        
        this.todos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            
            if (editingId === todo.id) {
                li.innerHTML = `
                    <input type="text" class="todo-input" value="${this.escapeHtml(todo.text)}" autofocus>
                    <div class="todo-actions">
                        <button class="save-btn">저장</button>
                        <button class="cancel-btn">취소</button>
                    </div>
                `;
                
                const input = li.querySelector('.todo-input');
                const saveBtn = li.querySelector('.save-btn');
                const cancelBtn = li.querySelector('.cancel-btn');
                
                setTimeout(() => input.focus(), 0);
                
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') this.saveEdit(todo.id, input.value);
                });
                input.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') this.cancelEdit();
                });
                saveBtn.addEventListener('click', () => this.saveEdit(todo.id, input.value));
                cancelBtn.addEventListener('click', () => this.cancelEdit());
            } else {
                li.innerHTML = `
                    <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
                    <span class="todo-text">${this.escapeHtml(todo.text)}</span>
                    <div class="todo-actions">
                        <button class="edit-btn">수정</button>
                        <button class="delete-btn">삭제</button>
                    </div>
                `;
                
                const checkbox = li.querySelector('.todo-checkbox');
                const editBtn = li.querySelector('.edit-btn');
                const deleteBtn = li.querySelector('.delete-btn');
                
                checkbox.addEventListener('change', () => this.toggleTodo(todo.id));
                editBtn.addEventListener('click', () => this.startEdit(todo.id));
                deleteBtn.addEventListener('click', () => this.deleteTodo(todo.id));
            }
            
            this.todoList.appendChild(li);
        });
        
        this.updateStats();
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

new TodoApp();

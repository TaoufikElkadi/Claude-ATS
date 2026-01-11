'use client'

import { useState, useEffect } from 'react'
import TodoItem from '@/components/TodoItem'
import { Todo, FilterType } from '@/types/todo'
import { getTodos, createTodo, updateTodo, deleteTodo } from '@/lib/api'

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [inputValue, setInputValue] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadTodos()
  }, [])

  async function loadTodos() {
    try {
      setIsLoading(true)
      setError(null)
      const data = await getTodos()
      setTodos(data)
    } catch (err) {
      setError('Could not connect to backend. Using local storage.')
      // Fallback to localStorage
      const stored = localStorage.getItem('todos')
      if (stored) setTodos(JSON.parse(stored))
    } finally {
      setIsLoading(false)
    }
  }

  // Save to localStorage as backup
  useEffect(() => {
    if (todos.length > 0 || !isLoading) {
      localStorage.setItem('todos', JSON.stringify(todos))
    }
  }, [todos, isLoading])

  async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault()
    if (!inputValue.trim()) return

    try {
      const newTodo = await createTodo(inputValue.trim())
      setTodos([...todos, newTodo])
      setInputValue('')
    } catch (err) {
      // Fallback to local creation
      const newTodo: Todo = {
        id: Date.now().toString(),
        text: inputValue.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
      }
      setTodos([...todos, newTodo])
      setInputValue('')
    }
  }

  async function handleToggleTodo(id: string) {
    const todo = todos.find(t => t.id === id)
    if (!todo) return

    try {
      await updateTodo(id, !todo.completed)
      setTodos(todos.map(t =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ))
    } catch (err) {
      // Fallback to local update
      setTodos(todos.map(t =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ))
    }
  }

  async function handleDeleteTodo(id: string) {
    try {
      await deleteTodo(id)
      setTodos(todos.filter(t => t.id !== id))
    } catch (err) {
      // Fallback to local delete
      setTodos(todos.filter(t => t.id !== id))
    }
  }

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active') return !todo.completed
    if (filter === 'completed') return todo.completed
    return true
  })

  const activeTodosCount = todos.filter(t => !t.completed).length

  return (
    <main className="container">
      <div className="header">
        <h1 className="title">Tasks</h1>
        <p className="subtitle">
          {activeTodosCount} {activeTodosCount === 1 ? 'task' : 'tasks'} remaining
        </p>
      </div>

      {error && (
        <div className="error-banner">
          <span>⚠️ {error}</span>
        </div>
      )}

      <form onSubmit={handleAddTodo} className="input-form">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Add a new task..."
          className="input-field"
          autoFocus
        />
        <button type="submit" className="add-btn">
          Add
        </button>
      </form>

      <div className="filters">
        {(['all', 'active', 'completed'] as FilterType[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`filter-btn ${filter === f ? 'active' : ''}`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading tasks...</p>
        </div>
      ) : (
        <div className="todos-list">
          {filteredTodos.length === 0 ? (
            <div className="empty-state">
              <p className="empty-text">
                {filter === 'completed' && 'No completed tasks yet'}
                {filter === 'active' && 'No active tasks'}
                {filter === 'all' && 'No tasks yet. Add one above.'}
              </p>
            </div>
          ) : (
            filteredTodos.map((todo, index) => (
              <div key={todo.id} style={{ animationDelay: `${index * 0.05}s` }}>
                <TodoItem
                  todo={todo}
                  onToggle={handleToggleTodo}
                  onDelete={handleDeleteTodo}
                />
              </div>
            ))
          )}
        </div>
      )}

      <style jsx>{`
        .container {
          max-width: 680px;
          margin: 0 auto;
          padding: 3rem 1.5rem;
          min-height: 100vh;
        }

        .header {
          margin-bottom: 3rem;
          animation: fadeIn 0.6s ease;
        }

        .title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 3.5rem;
          font-weight: 300;
          color: var(--text-primary);
          margin-bottom: 0.5rem;
          letter-spacing: -0.02em;
        }

        .subtitle {
          font-size: 0.9rem;
          color: var(--text-secondary);
          font-weight: 400;
        }

        .error-banner {
          background: #fff3cd;
          border: 1px solid #ffc107;
          color: #856404;
          padding: 1rem 1.5rem;
          border-radius: 8px;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
          animation: slideIn 0.3s ease;
        }

        .input-form {
          display: flex;
          gap: 0.75rem;
          margin-bottom: 2rem;
          animation: fadeIn 0.6s ease 0.2s backwards;
        }

        .input-field {
          flex: 1;
          padding: 1rem 1.5rem;
          border: 2px solid var(--border);
          border-radius: 8px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.95rem;
          background: var(--bg-secondary);
          color: var(--text-primary);
          transition: all 0.3s ease;
        }

        .input-field:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(193, 120, 84, 0.1);
        }

        .input-field::placeholder {
          color: var(--text-secondary);
          opacity: 0.5;
        }

        .add-btn {
          padding: 1rem 2rem;
          background: var(--accent);
          color: white;
          border: none;
          border-radius: 8px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.9rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .add-btn:hover {
          background: var(--accent-hover);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px var(--shadow);
        }

        .add-btn:active {
          transform: translateY(0);
        }

        .filters {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 2rem;
          animation: fadeIn 0.6s ease 0.3s backwards;
        }

        .filter-btn {
          padding: 0.5rem 1.25rem;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.85rem;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .filter-btn:hover {
          border-color: var(--accent);
          color: var(--accent);
        }

        .filter-btn.active {
          background: var(--accent);
          border-color: var(--accent);
          color: white;
        }

        .loading {
          text-align: center;
          padding: 3rem 0;
          animation: fadeIn 0.4s ease;
        }

        .spinner {
          width: 40px;
          height: 40px;
          margin: 0 auto 1rem;
          border: 3px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .loading p {
          color: var(--text-secondary);
          font-size: 0.9rem;
        }

        .todos-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .empty-state {
          text-align: center;
          padding: 4rem 2rem;
          animation: fadeIn 0.6s ease;
        }

        .empty-text {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1.5rem;
          color: var(--text-secondary);
          opacity: 0.6;
          font-weight: 300;
        }

        @media (max-width: 640px) {
          .container {
            padding: 2rem 1rem;
          }

          .title {
            font-size: 2.5rem;
          }

          .input-form {
            flex-direction: column;
          }

          .add-btn {
            width: 100%;
          }
        }
      `}</style>
    </main>
  )
}

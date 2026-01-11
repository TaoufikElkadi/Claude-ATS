'use client'

import { Todo } from '@/types/todo'

interface TodoItemProps {
  todo: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  return (
    <div className="todo-item" style={{ animationDelay: '0.1s' }}>
      <label className="todo-label">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggle(todo.id)}
          className="todo-checkbox"
        />
        <span className={`todo-text ${todo.completed ? 'completed' : ''}`}>
          {todo.text}
        </span>
      </label>
      <button
        onClick={() => onDelete(todo.id)}
        className="delete-btn"
        aria-label="Delete todo"
      >
        ×
      </button>

      <style jsx>{`
        .todo-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1.25rem 1.5rem;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 8px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          animation: slideIn 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          opacity: 0;
        }

        .todo-item:hover {
          transform: translateX(4px);
          box-shadow: -4px 0 0 0 var(--accent);
          border-left-color: var(--accent);
        }

        .todo-label {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex: 1;
          cursor: pointer;
          user-select: none;
        }

        .todo-checkbox {
          appearance: none;
          width: 20px;
          height: 20px;
          border: 2px solid var(--text-secondary);
          border-radius: 4px;
          cursor: pointer;
          position: relative;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .todo-checkbox:checked {
          background: var(--accent);
          border-color: var(--accent);
        }

        .todo-checkbox:checked::after {
          content: '';
          position: absolute;
          left: 5px;
          top: 2px;
          width: 5px;
          height: 9px;
          border: solid white;
          border-width: 0 2px 2px 0;
          transform: rotate(45deg);
        }

        .todo-text {
          font-size: 0.95rem;
          color: var(--text-primary);
          transition: all 0.3s ease;
          letter-spacing: -0.01em;
        }

        .todo-text.completed {
          color: var(--completed);
          text-decoration: line-through;
          opacity: 0.6;
        }

        .delete-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          font-size: 1.8rem;
          cursor: pointer;
          padding: 0.25rem 0.5rem;
          line-height: 1;
          transition: all 0.2s ease;
          opacity: 0;
          transform: scale(0.8);
        }

        .todo-item:hover .delete-btn {
          opacity: 1;
          transform: scale(1);
        }

        .delete-btn:hover {
          color: var(--accent-hover);
          transform: scale(1.1);
        }

        @media (max-width: 640px) {
          .todo-item {
            padding: 1rem;
          }

          .delete-btn {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  )
}

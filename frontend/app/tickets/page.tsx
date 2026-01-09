'use client';

import { useState, useEffect } from 'react';
import { getTickets, createTicket, updateTicket, deleteTicket } from '@/lib/api';
import { Ticket, TicketCreate, PriorityLevel, TicketStatus, TicketFilterType } from '@/types/ticket';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [filter, setFilter] = useState<TicketFilterType>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTickets();
  }, []);

  async function loadTickets() {
    try {
      setLoading(true);
      const fetchedTickets = await getTickets();
      setTickets(fetchedTickets);
      setError(null);
    } catch (err) {
      console.error('Failed to load tickets:', err);
      setError('Failed to load tickets. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    try {
      const newTicket: TicketCreate = {
        title: title.trim(),
        description: description.trim(),
        priority,
      };
      const createdTicket = await createTicket(newTicket);
      setTickets([createdTicket, ...tickets]);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setError(null);
    } catch (err) {
      console.error('Failed to create ticket:', err);
      setError('Failed to create ticket');
    }
  }

  async function handleStatusChange(ticketId: string, newStatus: TicketStatus) {
    try {
      const updatedTicket = await updateTicket(ticketId, { status: newStatus });
      setTickets(tickets.map(t => t.ticket_id === ticketId ? updatedTicket : t));
      setError(null);
    } catch (err) {
      console.error('Failed to update ticket:', err);
      setError('Failed to update ticket status');
    }
  }

  async function handleDelete(ticketId: string) {
    try {
      await deleteTicket(ticketId);
      setTickets(tickets.filter(t => t.ticket_id !== ticketId));
      setError(null);
    } catch (err) {
      console.error('Failed to delete ticket:', err);
      setError('Failed to delete ticket');
    }
  }

  const filteredTickets = tickets.filter(ticket => {
    if (filter === 'all') return true;
    return ticket.status === filter;
  });

  const statusCounts = {
    open: tickets.filter(t => t.status === 'open').length,
    in_progress: tickets.filter(t => t.status === 'in_progress').length,
    completed: tickets.filter(t => t.status === 'completed').length,
    closed: tickets.filter(t => t.status === 'closed').length,
  };

  const getPriorityColor = (priority: PriorityLevel) => {
    switch (priority) {
      case 'high': return '#dc2626';
      case 'medium': return '#ea580c';
      case 'low': return '#65a30d';
      default: return '#6b7280';
    }
  };

  const getStatusColor = (status: TicketStatus) => {
    switch (status) {
      case 'open': return '#3b82f6';
      case 'in_progress': return '#f59e0b';
      case 'completed': return '#10b981';
      case 'closed': return '#6b7280';
      default: return '#6b7280';
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Support Tickets</h1>
        <p className="subtitle">Submit and track feature requests and issues</p>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="ticket-form">
        <h2>Create New Ticket</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief description of the issue or request"
              className="input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide detailed information about your request"
              className="textarea"
              rows={4}
            />
          </div>

          <div className="form-group">
            <label htmlFor="priority">Priority</label>
            <select
              id="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="select"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <button type="submit" className="btn-primary" disabled={!title.trim() || !description.trim()}>
            Submit Ticket
          </button>
        </form>
      </div>

      <div className="filters">
        <button
          className={filter === 'all' ? 'filter-btn active' : 'filter-btn'}
          onClick={() => setFilter('all')}
        >
          All ({tickets.length})
        </button>
        <button
          className={filter === 'open' ? 'filter-btn active' : 'filter-btn'}
          onClick={() => setFilter('open')}
        >
          Open ({statusCounts.open})
        </button>
        <button
          className={filter === 'in_progress' ? 'filter-btn active' : 'filter-btn'}
          onClick={() => setFilter('in_progress')}
        >
          In Progress ({statusCounts.in_progress})
        </button>
        <button
          className={filter === 'completed' ? 'filter-btn active' : 'filter-btn'}
          onClick={() => setFilter('completed')}
        >
          Completed ({statusCounts.completed})
        </button>
        <button
          className={filter === 'closed' ? 'filter-btn active' : 'filter-btn'}
          onClick={() => setFilter('closed')}
        >
          Closed ({statusCounts.closed})
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading tickets...</p>
        </div>
      ) : (
        <div className="tickets-list">
          {filteredTickets.length === 0 ? (
            <p className="empty-state">
              {filter === 'all' ? 'No tickets yet. Create one above!' : `No ${filter} tickets.`}
            </p>
          ) : (
            filteredTickets.map((ticket) => (
              <div key={ticket.ticket_id} className="ticket-card">
                <div className="ticket-header">
                  <h3>{ticket.title}</h3>
                  <div className="ticket-badges">
                    <span className="badge" style={{ backgroundColor: getPriorityColor(ticket.priority) }}>
                      {ticket.priority}
                    </span>
                    <span className="badge" style={{ backgroundColor: getStatusColor(ticket.status) }}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <p className="ticket-description">{ticket.description}</p>

                <div className="ticket-meta">
                  <span className="ticket-date">
                    Created: {new Date(ticket.created_at).toLocaleDateString()}
                  </span>
                  {ticket.completed_at && (
                    <span className="ticket-date">
                      Completed: {new Date(ticket.completed_at).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="ticket-actions">
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(ticket.ticket_id, e.target.value as TicketStatus)}
                    className="status-select"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="closed">Closed</option>
                  </select>

                  <button
                    onClick={() => handleDelete(ticket.ticket_id)}
                    className="btn-delete"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <style jsx>{`
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }

        .header {
          text-align: center;
          margin-bottom: 3rem;
        }

        .header h1 {
          font-size: 2.5rem;
          margin-bottom: 0.5rem;
          color: var(--color-text-primary);
        }

        .subtitle {
          font-size: 1.1rem;
          color: var(--color-text-secondary);
        }

        .error-banner {
          background-color: #fee;
          border: 1px solid #fcc;
          border-radius: 8px;
          padding: 1rem;
          margin-bottom: 2rem;
          color: #c00;
        }

        .ticket-form {
          background-color: var(--color-bg-secondary);
          border: 1px solid var(--color-border);
          border-radius: 12px;
          padding: 2rem;
          margin-bottom: 2rem;
        }

        .ticket-form h2 {
          font-size: 1.5rem;
          margin-bottom: 1.5rem;
          color: var(--color-text-primary);
        }

        .form-group {
          margin-bottom: 1.5rem;
        }

        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .input, .textarea, .select {
          width: 100%;
          padding: 0.75rem;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 1rem;
          font-family: inherit;
          background-color: var(--color-bg-primary);
          color: var(--color-text-primary);
          transition: border-color 0.2s;
        }

        .input:focus, .textarea:focus, .select:focus {
          outline: none;
          border-color: var(--color-accent);
        }

        .textarea {
          resize: vertical;
          min-height: 100px;
        }

        .btn-primary {
          background-color: var(--color-accent);
          color: white;
          border: none;
          padding: 0.75rem 2rem;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .btn-primary:hover:not(:disabled) {
          opacity: 0.9;
        }

        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .filters {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
        }

        .filter-btn {
          padding: 0.5rem 1rem;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background-color: var(--color-bg-secondary);
          color: var(--color-text-primary);
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.9rem;
        }

        .filter-btn:hover {
          border-color: var(--color-accent);
        }

        .filter-btn.active {
          background-color: var(--color-accent);
          color: white;
          border-color: var(--color-accent);
        }

        .loading {
          text-align: center;
          padding: 3rem;
          color: var(--color-text-secondary);
        }

        .spinner {
          border: 3px solid var(--color-border);
          border-top: 3px solid var(--color-accent);
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
          margin: 0 auto 1rem;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .tickets-list {
          display: grid;
          gap: 1.5rem;
        }

        .empty-state {
          text-align: center;
          padding: 3rem;
          color: var(--color-text-secondary);
          font-size: 1.1rem;
        }

        .ticket-card {
          background-color: var(--color-bg-secondary);
          border: 1px solid var(--color-border);
          border-radius: 12px;
          padding: 1.5rem;
          transition: box-shadow 0.2s;
        }

        .ticket-card:hover {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }

        .ticket-header {
          display: flex;
          justify-content: space-between;
          align-items: start;
          gap: 1rem;
          margin-bottom: 1rem;
        }

        .ticket-header h3 {
          font-size: 1.25rem;
          margin: 0;
          color: var(--color-text-primary);
          flex: 1;
        }

        .ticket-badges {
          display: flex;
          gap: 0.5rem;
          flex-shrink: 0;
        }

        .badge {
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          color: white;
          text-transform: uppercase;
        }

        .ticket-description {
          color: var(--color-text-secondary);
          margin-bottom: 1rem;
          line-height: 1.6;
        }

        .ticket-meta {
          display: flex;
          gap: 1.5rem;
          margin-bottom: 1rem;
          font-size: 0.85rem;
          color: var(--color-text-secondary);
        }

        .ticket-date {
          display: flex;
          align-items: center;
        }

        .ticket-actions {
          display: flex;
          gap: 1rem;
          padding-top: 1rem;
          border-top: 1px solid var(--color-border);
        }

        .status-select {
          flex: 1;
          padding: 0.5rem;
          border: 1px solid var(--color-border);
          border-radius: 6px;
          background-color: var(--color-bg-primary);
          color: var(--color-text-primary);
          cursor: pointer;
        }

        .btn-delete {
          padding: 0.5rem 1rem;
          border: 1px solid #dc2626;
          border-radius: 6px;
          background-color: transparent;
          color: #dc2626;
          cursor: pointer;
          transition: all 0.2s;
          font-weight: 500;
        }

        .btn-delete:hover {
          background-color: #dc2626;
          color: white;
        }

        @media (max-width: 640px) {
          .container {
            padding: 1rem;
          }

          .header h1 {
            font-size: 2rem;
          }

          .ticket-header {
            flex-direction: column;
            align-items: start;
          }

          .ticket-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}

export type PriorityLevel = 'low' | 'medium' | 'high';
export type TicketStatus = 'open' | 'in_progress' | 'completed' | 'closed';

export interface Ticket {
  ticket_id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: PriorityLevel;
  created_at: string;
  completed_at: string | null;
}

export interface TicketCreate {
  title: string;
  description: string;
  priority: PriorityLevel;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: PriorityLevel;
}

export type TicketFilterType = 'all' | 'open' | 'in_progress' | 'completed' | 'closed';

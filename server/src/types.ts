export type AgentStatus = 'idle' | 'running' | 'waiting_approval' | 'completed' | 'error' | 'paused';

export type SimulationPhase = 1 | 2 | 3 | 4;

export interface AgentRecord {
  id: string;
  name: string;
  role: string;
  description: string;
  system_instructions: string;
  model: string;
  read_permissions: string[];
  write_permissions: string[];
  triggers: string[];
  status: AgentStatus;
  last_run_at: string | null;
  tasks_completed: number;
  error_message: string | null;
  color: string;
}

export interface AgentLogRecord {
  id: number;
  agent_id: string;
  agent_name: string;
  phase: number;
  trigger_event: string;
  input_payload: string;
  output_payload: string;
  read_keys: string[];
  write_keys: string[];
  execution_mode: 'simulation' | 'live_ai';
  status: 'success' | 'error' | 'pending_approval';
  duration_ms: number;
  created_at: string;
}

export interface BoardTask {
  id: string;
  title: string;
  description: string;
  assigned_agent: string;
  status: 'backlog' | 'in_progress' | 'awaiting_approval' | 'verified';
  priority: 'low' | 'medium' | 'high' | 'critical';
  phase: number;
  depends_on: string[];
  requires_approval: boolean;
  approval_status: 'none' | 'pending' | 'approved' | 'rejected';
  approval_reason: string | null;
  updated_at: string;
}

export interface BoardVersion {
  id: number;
  version: number;
  author_agent: string;
  summary: string;
  state_snapshot: string;
  created_at: string;
}

export interface EventState {
  id: number;
  version: number;
  event_name: string;
  location: string;
  venue_room: string;
  venue_capacity: number;
  event_date: string;
  organizer: string;
  expected_attendees: number;
  total_budget: number;
  current_phase: SimulationPhase;
  phase_verified: boolean;
  keynote_speaker: string;
  speaker_status: 'confirmed' | 'cancelled' | 'replaced';
  catering_headcount: number;
  catering_dietary_notes: string;
  conflicts: ConflictItem[];
  updated_at: string;
}

export interface ConflictItem {
  id: string;
  type: 'budget' | 'capacity' | 'catering' | 'speaker' | 'dependency';
  severity: 'warning' | 'critical';
  message: string;
  detected_by: string;
  resolved: boolean;
}

export interface BudgetItem {
  id: string;
  category: string;
  description: string;
  allocated: number;
  spent: number;
  status: 'planned' | 'approved' | 'overspent';
  owner_agent: string;
  requires_approval: boolean;
  approved: boolean;
}

export interface AttendeeRecord {
  id: string;
  name: string;
  email: string;
  role: 'Developer' | 'Founder' | 'Investor' | 'Student';
  organization: string;
  dietary: 'Standard' | 'Vegetarian' | 'Vegan' | 'Jain' | 'Gluten-Free';
  checked_in: boolean;
  registered_at: string;
  ticket_type: 'General' | 'VIP' | 'Speaker' | 'Student';
}

export interface MarketingAsset {
  id: string;
  type: 'flyer' | 'social' | 'invitation' | 'reminder';
  title: string;
  channel: string;
  content: string;
  status: 'draft' | 'awaiting_approval' | 'approved' | 'published';
  updated_at: string;
}

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  speaker: string;
  room: string;
  status: 'upcoming' | 'live' | 'completed' | 'delayed';
}

export interface EventIssue {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high';
  assigned_agent: string;
  status: 'open' | 'mitigated' | 'resolved';
  resolution: string | null;
  created_at: string;
}

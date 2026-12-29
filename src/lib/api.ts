import { handleLocalFallback } from './localSim';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return await handleLocalFallback(path, options);
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data;
  } catch (err: any) {
    // Fallback to in-browser simulation when static host (e.g. Vercel without backend) is unreachable
    if (err instanceof SyntaxError || err?.message?.includes('Failed to fetch')) {
      return await handleLocalFallback(path, options);
    }
    throw err;
  }
}

export const api = {
  getHealth: () => request<{ ok: boolean; liveAI: boolean; mode: string; modeLabel: string }>('/health'),
  getOverview: () => request<any>('/overview'),
  getAgents: () => request<{ agents: any[]; logs: any[] }>('/agents'),
  getAgentLogs: () => request<{ logs: any[] }>('/agents/logs'),
  runAgent: (id: string, trigger?: string) => request<any>(`/agents/${id}/run`, { method: 'POST', body: JSON.stringify({ trigger }) }),
  pauseAgent: (id: string) => request<any>(`/agents/${id}/pause`, { method: 'POST' }),
  resumeAgent: (id: string) => request<any>(`/agents/${id}/resume`, { method: 'POST' }),
  retryAgent: (id: string) => request<any>(`/agents/${id}/retry`, { method: 'POST' }),
  updateAgentConfig: (id: string, payload: { model?: string; system_instructions?: string }) =>
    request<any>(`/agents/${id}/config`, { method: 'PATCH', body: JSON.stringify(payload) }),

  getBoard: () => request<any>('/board'),
  createTask: (payload: any) => request<any>('/board/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id: string, payload: { status?: string; approval_action?: 'approve' | 'reject' }) =>
    request<any>(`/board/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  resolveConflict: (id: string) => request<any>(`/board/conflicts/${id}/resolve`, { method: 'POST' }),

  getSimulationSequence: () => request<{ steps: any[] }>('/simulation/sequence'),
  runSequenceStep: (stepIndex: number) =>
    request<any>('/simulation/sequence-step', { method: 'POST', body: JSON.stringify({ stepIndex }) }),
  verifyPhase: () => request<any>('/simulation/verify', { method: 'POST' }),
  advancePhase: () => request<any>('/simulation/advance', { method: 'POST' }),
  triggerScenario: (scenario: string) => request<any>('/simulation/scenario', { method: 'POST', body: JSON.stringify({ scenario }) }),
  resetSimulation: () => request<any>('/simulation/reset', { method: 'POST' }),

  getBudget: () => request<{ totalBudget: number; items: any[] }>('/budget'),
  addBudgetItem: (payload: any) => request<any>('/budget', { method: 'POST', body: JSON.stringify(payload) }),
  updateBudgetItem: (id: string, payload: { approved?: boolean; spent?: number }) =>
    request<any>(`/budget/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  getMarketing: () => request<{ assets: any[]; eventInfo: any }>('/marketing'),
  generateMarketing: (payload: { type: string; title: string; channel: string }) =>
    request<any>('/marketing/generate', { method: 'POST', body: JSON.stringify(payload) }),
  updateMarketing: (id: string, payload: { status?: string; content?: string }) =>
    request<any>(`/marketing/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  getAttendees: () => request<{ attendees: any[] }>('/attendees'),
  addAttendee: (payload: any) => request<any>('/attendees', { method: 'POST', body: JSON.stringify(payload) }),
  toggleCheckin: (id: string, checked_in: boolean) =>
    request<any>(`/attendees/${id}/checkin`, { method: 'PATCH', body: JSON.stringify({ checked_in }) }),

  getEventNight: () => request<any>('/event-night'),
  createIssue: (payload: { title: string; severity: string; assigned_agent: string }) =>
    request<any>('/event-night/issues', { method: 'POST', body: JSON.stringify({ ...payload }) }),
  updateIssue: (id: string, payload: { status: string; resolution?: string }) =>
    request<any>(`/event-night/issues/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateScheduleItem: (id: string, status: string) =>
    request<any>(`/event-night/schedule/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  getAnalytics: () => request<any>('/analytics'),
};

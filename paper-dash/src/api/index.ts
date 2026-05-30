import api from './config';

export interface Master {
  id: number;
  name: string;
  employee_id: string;
  phone?: string;
  experience_years: number;
  avatar?: string;
  is_active: boolean;
  created_at: string;
}

export interface PaperRecord {
  id: number;
  master_id: number;
  master_name?: string;
  image_path: string;
  thickness_uniformity: number;
  viscosity_score: number;
  water_flow_score: number;
  overall_score: number;
  is_qualified: boolean;
  analysis_result: string;
  created_at: string;
  master?: Master;
}

export interface DailyStats {
  date: string;
  total_count: number;
  qualified_count: number;
  pass_rate: number;
  avg_score: number;
}

export interface MasterStats {
  master_id: number;
  master_name: string;
  employee_id: string;
  experience_years: number;
  total_count: number;
  qualified_count: number;
  pass_rate: number;
  avg_score: number;
  today_count: number;
  today_qualified: number;
  today_pass_rate: number;
}

export interface SummaryStats {
  today: {
    total_count: number;
    qualified_count: number;
    pass_rate: number;
    avg_score: number;
  };
  total: {
    total_count: number;
    qualified_count: number;
    pass_rate: number;
    avg_score: number;
  };
  active_masters: number;
  recent_records: Array<{
    id: number;
    master_name: string;
    is_qualified: boolean;
    overall_score: number;
    created_at: string;
  }>;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),

  getMe: () => api.get('/auth/me'),
};

export const masterApi = {
  list: (params?: { is_active?: boolean }) =>
    api.get<Master[]>('/masters', { params }),

  get: (id: number) => api.get<Master>(`/masters/${id}`),

  create: (data: Omit<Master, 'id' | 'created_at' | 'is_active' | 'avatar'>) =>
    api.post<Master>('/masters', data),

  update: (id: number, data: Partial<Master>) =>
    api.put<Master>(`/masters/${id}`, data),

  delete: (id: number) => api.delete(`/masters/${id}`),
};

export const recordApi = {
  list: (params?: {
    master_id?: number;
    is_qualified?: boolean;
    date_from?: string;
    date_to?: string;
    skip?: number;
    limit?: number;
  }) => api.get<PaperRecord[]>('/records', { params }),

  get: (id: number) => api.get<PaperRecord>(`/records/${id}`),

  getImageUrl: (filename: string) => `/api/records/image/${filename}`,
};

export const statsApi = {
  daily: (days?: number, masterId?: number) =>
    api.get<DailyStats[]>('/stats/daily', {
      params: { days, master_id: masterId },
    }),

  masters: () => api.get<MasterStats[]>('/stats/masters'),

  summary: () => api.get<SummaryStats>('/stats/summary'),
};

export interface AutoFeedStatus {
  enabled: boolean;
  consecutive_thin_count: number;
  thickness_threshold: number;
  last_feed_time?: string;
  last_feed_success?: boolean;
}

export interface FeedRecord {
  id: number;
  triggered_by: string;
  trigger_reason?: string;
  success: boolean;
  message?: string;
  created_at: string;
}

export const autoFeedApi = {
  getStatus: () => api.get<AutoFeedStatus>('/auto-feed/status'),

  toggle: (enabled: boolean) =>
    api.put('/auto-feed/toggle', { value: enabled ? 'true' : 'false' }),

  manualFeed: () => api.post('/auto-feed/manual'),

  getHistory: (params?: { skip?: number; limit?: number }) =>
    api.get<FeedRecord[]>('/auto-feed/history', { params }),
};

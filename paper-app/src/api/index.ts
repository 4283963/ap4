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
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/api/auth/login', { username, password }),

  getMe: () => api.get('/api/auth/me'),
};

export const masterApi = {
  list: () => api.get<Master[]>('/api/masters'),

  get: (id: number) => api.get<Master>(`/api/masters/${id}`),

  create: (data: Omit<Master, 'id' | 'created_at' | 'is_active' | 'avatar'>) =>
    api.post<Master>('/api/masters', data),

  update: (id: number, data: Partial<Master>) =>
    api.put<Master>(`/api/masters/${id}`, data),

  delete: (id: number) => api.delete(`/api/masters/${id}`),
};

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;

export const recordApi = {
  upload: async (masterId: number, uri: string) => {
    const response = await fetch(uri);
    const blob = await response.blob();

    if (blob.size > MAX_UPLOAD_SIZE) {
      throw {
        response: {
          data: {
            detail: `图片大小超出限制，最大允许 10MB，当前 ${(blob.size / (1024 * 1024)).toFixed(1)}MB`,
          },
        },
      };
    }

    const formData = new FormData();
    const uriParts = uri.split('.');
    const fileType = uriParts[uriParts.length - 1];

    formData.append('file', {
      uri,
      name: `photo_${Date.now()}.${fileType}`,
      type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
    } as any);

    formData.append('master_id', masterId.toString());

    return api.post('/api/records/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    });
  },

  list: (params?: {
    master_id?: number;
    is_qualified?: boolean;
    date_from?: string;
    date_to?: string;
    skip?: number;
    limit?: number;
  }) => api.get<PaperRecord[]>('/api/records', { params }),

  get: (id: number) => api.get<PaperRecord>(`/api/records/${id}`),

  getImageUrl: (filename: string) =>
    `${api.defaults.baseURL}/api/records/image/${filename}`,
};

export const statsApi = {
  daily: (days?: number, masterId?: number) =>
    api.get('/api/stats/daily', {
      params: { days, master_id: masterId },
    }),

  masters: () => api.get('/api/stats/masters'),

  summary: () => api.get('/api/stats/summary'),
};

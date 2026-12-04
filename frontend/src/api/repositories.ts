import client from './client'

export interface Repository {
  id: number
  name: string
  description?: string
  framework: string
  tags?: string
  owner_id: number
  created_at: string
  updated_at: string
  problem_statement?: string
  input_format?: string
  output_format?: string
  example_usage?: string
}

export interface RepositoryDetail extends Repository {
  owner: {
    id: number
    username: string
    email: string
    bio?: string
    created_at: string
  }
  versions: ModelVersion[]
}

export interface ModelVersion {
  id: number
  repository_id: number
  version_number: string
  filename: string
  file_size: number
  framework: string
  description?: string
  created_at: string
}

export interface CreateRepositoryRequest {
  name: string
  description?: string
  framework: string
  tags?: string
  problem_statement?: string
  input_format?: string
  output_format?: string
  example_usage?: string
}

export interface UpdateRepositoryRequest extends CreateRepositoryRequest {}

export const repositoriesAPI = {
  list: (page: number = 1, per_page: number = 20) =>
    client.get<{ total: number; page: number; per_page: number; items: Repository[] }>('/', {
      params: { page, per_page }
    }),

  search: (q: string, framework?: string, tags?: string, page: number = 1) =>
    client.get<{ total: number; page: number; per_page: number; items: Repository[] }>('/search', {
      params: { q, framework, tags, page, per_page: 20 }
    }),

  get: (id: number) => client.get<RepositoryDetail>(`/${id}`),

  create: (data: CreateRepositoryRequest) => client.post<Repository>('/', data),

  update: (id: number, data: UpdateRepositoryRequest) => client.patch<Repository>(`/${id}`, data),

  delete: (id: number) => client.delete(`/${id}`),

  getByOwner: (username: string, page: number = 1) =>
    client.get<{ total: number; page: number; per_page: number; items: Repository[] }>(`/by-owner/${username}`, {
      params: { page, per_page: 20 }
    }),
}

export const modelVersionsAPI = {
  upload: (repoId: number, file: File, versionNumber: string, framework: string, description?: string) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('version_number', versionNumber)
    formData.append('framework', framework)
    if (description) formData.append('description', description)
    
    return client.post<ModelVersion>(`/model-versions/${repoId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  get: (id: number) => client.get<ModelVersion>(`/model-versions/${id}`),

  download: (id: number) => client.get(`/model-versions/${id}/download`, { responseType: 'blob' }),

  list: (repoId: number) => client.get<ModelVersion[]>(`/model-versions/repo/${repoId}/versions`),

  delete: (id: number) => client.delete(`/model-versions/${id}`),
}

export const usersAPI = {
  getCurrentProfile: () => client.get('/users/me'),

  updateProfile: (bio: string) => client.patch('/users/me', { bio }),

  getProfile: (username: string) => client.get(`/users/${username}`),
}

export const statsAPI = {
  getStats: () => client.get('/health'),
}

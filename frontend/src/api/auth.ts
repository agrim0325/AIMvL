import client from './client'

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user_id: number
  username: string
}

export const authAPI = {
  login: (data: LoginRequest) => client.post<TokenResponse>('/auth/login', data),
  register: (data: RegisterRequest) => client.post<TokenResponse>('/auth/register', data),
  verify: (token: string) => client.post('/auth/verify', { token }),
}

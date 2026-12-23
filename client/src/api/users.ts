import type { Role, StatusHistoryEvent, User } from '../types';
import { apiRequest } from './client';

export const usersApi = {
  list: async (): Promise<User[]> => apiRequest<User[]>('/users'),

  changeRole: async (id: string, role: Role): Promise<User> =>
    apiRequest<User>(`/users/${id}/role`, { method: 'PUT', body: { role } }),
};

export const eventsApi = {
  list: async (limit = 100): Promise<StatusHistoryEvent[]> =>
    apiRequest<StatusHistoryEvent[]>(`/events?limit=${limit}`),
};

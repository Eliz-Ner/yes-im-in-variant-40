import type { ApprovalDecisionDto, ApprovalStage, ApprovalStageCreateDto, ApprovalState } from '../types';
import { apiRequest } from './client';

export const approvalsApi = {
  get: async (applicationId: string): Promise<ApprovalState> => {
    return apiRequest<ApprovalState>(`/applications/${applicationId}/approvals`);
  },

  decide: async (applicationId: string, data: ApprovalDecisionDto): Promise<ApprovalState> => {
    return apiRequest<ApprovalState>(`/applications/${applicationId}/approvals`, {
      method: 'POST',
      body: data,
    });
  },

  listStages: async (): Promise<ApprovalStage[]> => {
    return apiRequest<ApprovalStage[]>('/approval-stages');
  },

  createStage: async (data: ApprovalStageCreateDto): Promise<ApprovalStage> => {
    return apiRequest<ApprovalStage>('/approval-stages', {
      method: 'POST',
      body: data,
    });
  },

  deleteStage: async (id: string): Promise<void> => {
    return apiRequest<void>(`/approval-stages/${id}`, {
      method: 'DELETE',
    });
  },
};

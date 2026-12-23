import type { Attachment } from '../types';
import { apiRequest } from './client';

export const attachmentsApi = {
  list: async (applicationId?: string): Promise<Attachment[]> => {
    const params = applicationId ? `?applicationId=${applicationId}` : '';
    return apiRequest<Attachment[]>(`/attachments${params}`);
  },

  get: async (id: string): Promise<Attachment> => {
    return apiRequest<Attachment>(`/attachments/${id}`);
  },

  // Загрузка настоящего файла: тело запроса - сам файл, тип файла передаётся в Content-Type.
  upload: async (applicationId: string, file: File): Promise<Attachment> => {
    const query = new URLSearchParams({ applicationId, filename: file.name });
    return apiRequest<Attachment>(`/attachments?${query.toString()}`, {
      method: 'POST',
      rawBody: file,
      headers: { 'Content-Type': file.type },
    });
  },

  // Скачивание идёт через fetch с токеном: ссылка <a href> токен не передаст.
  download: async (attachment: Attachment): Promise<void> => {
    const blob = await apiRequest<Blob>(`/attachments/${attachment.id}/download`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = attachment.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  delete: async (id: string): Promise<void> => {
    return apiRequest<void>(`/attachments/${id}`, {
      method: 'DELETE',
    });
  },
};

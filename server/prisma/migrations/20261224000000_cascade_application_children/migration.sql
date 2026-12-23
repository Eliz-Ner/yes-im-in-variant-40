-- Удаление заявки удаляет её вложения и историю статусов (иначе DELETE /applications/:id падал с 500).
ALTER TABLE "Attachment" DROP CONSTRAINT "Attachment_applicationId_fkey";
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StatusHistory" DROP CONSTRAINT "StatusHistory_applicationId_fkey";
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

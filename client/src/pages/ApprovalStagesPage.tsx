import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { approvalsApi } from '../api';
import {
  Button,
  Card,
  CardBody,
  Badge,
  Loading,
  EmptyState,
  Alert,
  ConfirmDialog,
  Modal,
  Input,
  Select,
} from '../components';
import type { ApprovalStage, ApprovalStageCreateDto, ApproverRole } from '../types';

const ROLE_OPTIONS = [
  { value: 'moderator', label: 'Модератор' },
  { value: 'admin', label: 'Администратор' },
];

const ROLE_LABELS: Record<ApproverRole, string> = {
  moderator: 'Модератор',
  admin: 'Администратор',
};

export const ApprovalStagesPage: React.FC = () => {
  const [stages, setStages] = useState<ApprovalStage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState<ApprovalStageCreateDto>({
    name: '',
    order: 1,
    approverRole: 'moderator',
  });

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadStages = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await approvalsApi.listStages();
      setStages([...data].sort((a, b) => a.order - b.order));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки этапов');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStages();
  }, [loadStages]);

  const openCreateModal = () => {
    const nextOrder = stages.length ? Math.max(...stages.map((s) => s.order)) + 1 : 1;
    setFormData({ name: '', order: nextOrder, approverRole: 'moderator' });
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormError(null);
  };

  const handleSave = async () => {
    if (formData.name.trim() === '') {
      setFormError('Введите название этапа.');
      return;
    }
    if (formData.order < 1) {
      setFormError('Порядок должен быть не меньше 1.');
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      await approvalsApi.createStage({ ...formData, name: formData.name.trim() });
      closeModal();
      loadStages();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось сохранить этап');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      await approvalsApi.deleteStage(deleteId);
      setDeleteId(null);
      loadStages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить этап');
      setDeleteId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Loading size="lg" text="Загрузка этапов..." />;
  }

  return (
    <div className="page-approval-stages">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Этапы согласования</h1>
          <p className="page-header-subtitle">
            Заявка проходит этапы по порядку. После последнего согласованного этапа она получает
            статус «approved».
          </p>
        </div>
        <Button variant="primary" onClick={openCreateModal} data-testid="create-btn">
          <Plus size={18} />
          Новый этап
        </Button>
      </div>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {!stages.length ? (
        <EmptyState
          title="Этапов пока нет"
          description="Без этапов заявки некому согласовывать. Создайте хотя бы один."
          action={
            <Button variant="primary" onClick={openCreateModal}>
              <Plus size={18} />
              Создать этап
            </Button>
          }
        />
      ) : (
        <ol className="approval-stage-admin-list">
          {stages.map((stage) => (
            <li key={stage.id}>
              <Card data-testid={`item-${stage.id}`}>
                <CardBody>
                  <div className="approval-stage-admin-row">
                    <span className="approval-stage-admin-order">{stage.order}</span>
                    <div className="approval-stage-admin-info">
                      <h3>{stage.name}</h3>
                      <Badge variant="info">Решает: {ROLE_LABELS[stage.approverRole]}</Badge>
                    </div>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteId(stage.id)}
                      data-testid="delete-btn"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ol>
      )}

      <Modal isOpen={showModal} onClose={closeModal} title="Новый этап согласования" size="sm">
        <div className="status-form">
          {formError && <Alert variant="error">{formError}</Alert>}
          <Input
            label="Название"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Например: Проверка юристом"
            required
          />
          <Input
            type="number"
            label="Порядок"
            value={formData.order.toString()}
            onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value, 10) || 0 })}
            min={1}
          />
          <Select
            label="Кто согласует"
            value={formData.approverRole}
            onChange={(e) => setFormData({ ...formData, approverRole: e.target.value as ApproverRole })}
            options={ROLE_OPTIONS}
          />
          <div className="status-change-form-actions">
            <Button variant="secondary" onClick={closeModal}>
              Отмена
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={isSaving} data-testid="save-btn">
              Создать
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Удаление этапа"
        message="Этап можно удалить, только если по нему ещё нет решений. Продолжить?"
        confirmText="Удалить"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

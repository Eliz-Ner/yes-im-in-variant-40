import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User as UserIcon, FileText } from 'lucide-react';
import { useAuth } from '../contexts';
import { authApi } from '../api';
import type { User } from '../types';
import { Card, CardBody, Alert, Loading } from '../components';

const roleLabels: Record<string, string> = {
  admin: 'Администратор',
  moderator: 'Модератор',
  user: 'Пользователь',
};

export const ProfilePage: React.FC = () => {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<User | null>(authUser);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authApi
      .me()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Не удалось загрузить профиль');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading && !profile) {
    return <Loading />;
  }

  return (
    <div className="page-container" data-testid="profile-page">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Профиль</h1>
          <p className="page-header-subtitle">Данные вашей учётной записи</p>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {profile && (
        <Card>
          <CardBody>
            <div className="admin-card-icon" aria-hidden="true">
              <UserIcon size={32} />
            </div>
            <dl className="admin-info-grid">
              <div className="admin-info-item">
                <dt className="admin-info-label">Имя пользователя</dt>
                <dd className="admin-info-value" data-testid="profile-username">{profile.username}</dd>
              </div>
              <div className="admin-info-item">
                <dt className="admin-info-label">Email</dt>
                <dd className="admin-info-value" data-testid="profile-email">{profile.email}</dd>
              </div>
              <div className="admin-info-item">
                <dt className="admin-info-label">Роль</dt>
                <dd className="admin-info-value" data-testid="profile-role">
                  {roleLabels[profile.role] ?? profile.role}
                </dd>
              </div>
              <div className="admin-info-item">
                <dt className="admin-info-label">Дата регистрации</dt>
                <dd className="admin-info-value">
                  {new Date(profile.createdAt).toLocaleDateString('ru-RU')}
                </dd>
              </div>
            </dl>
            <p>
              <Link to="/applications" className="header-link">
                <FileText size={18} aria-hidden="true" />
                <span>Мои заявки</span>
              </Link>
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

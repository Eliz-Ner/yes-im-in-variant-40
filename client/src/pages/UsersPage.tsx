import React, { useCallback, useEffect, useState } from 'react';
import { usersApi } from '../api';
import { useAuth } from '../contexts';
import { Alert, Badge, Card, CardBody, Loading, Select } from '../components';
import type { Role, User } from '../types';

const ROLE_OPTIONS = [
  { value: 'user', label: 'Пользователь' },
  { value: 'moderator', label: 'Модератор' },
  { value: 'admin', label: 'Администратор' },
];

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setUsers(await usersApi.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки пользователей');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = async (target: User, role: Role) => {
    setError(null);
    try {
      const updated = await usersApi.changeRole(target.id, role);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось изменить роль');
    }
  };

  if (isLoading) return <Loading />;

  return (
    <div className="page-users">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Пользователи</h1>
          <p className="page-header-subtitle">Список пользователей и смена ролей</p>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardBody>
          <table className="simple-table" data-testid="users-table">
            <thead>
              <tr>
                <th>Имя</th>
                <th>Email</th>
                <th>Регистрация</th>
                <th>Роль</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.username} {u.id === currentUser?.id && <Badge>это вы</Badge>}
                  </td>
                  <td>{u.email}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString('ru-RU')}</td>
                  <td>
                    <Select
                      aria-label={`Роль пользователя ${u.username}`}
                      value={u.role}
                      options={ROLE_OPTIONS}
                      disabled={u.id === currentUser?.id}
                      onChange={(e) => handleRoleChange(u, e.target.value as Role)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
};

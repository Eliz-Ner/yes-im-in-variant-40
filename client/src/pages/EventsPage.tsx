import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api';
import { useAuth } from '../contexts';
import { Alert, Badge, Card, CardBody, EmptyState, Loading } from '../components';
import type { StatusHistoryEvent } from '../types';

export const EventsPage: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<StatusHistoryEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    eventsApi
      .list(200)
      .then(setEvents)
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки журнала'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <Loading />;

  return (
    <div className="page-events">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Журнал событий</h1>
          <p className="page-header-subtitle">
            {user?.role === 'user' ? 'Изменения по вашим заявкам' : 'Изменения статусов по всем заявкам'}
          </p>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {events.length === 0 && !error ? (
        <EmptyState title="Событий пока нет" description="Здесь появятся изменения статусов заявок." />
      ) : (
        <Card>
          <CardBody>
            <table className="simple-table" data-testid="events-table">
              <thead>
                <tr>
                  <th>Время</th>
                  <th>Заявка</th>
                  <th>Изменение</th>
                  <th>Кто</th>
                  <th>Комментарий</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.changedAt).toLocaleString('ru-RU')}</td>
                    <td>
                      <Link to={`/applications/${e.application.id}`}>{e.application.form.name}</Link>
                    </td>
                    <td>
                      {e.fromStatus && (
                        <>
                          <Badge color={e.fromStatus.color || undefined}>{e.fromStatus.name}</Badge> →{' '}
                        </>
                      )}
                      <Badge color={e.toStatus.color || undefined}>{e.toStatus.name}</Badge>
                    </td>
                    <td>{e.changedBy.username}</td>
                    <td>{e.comment ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

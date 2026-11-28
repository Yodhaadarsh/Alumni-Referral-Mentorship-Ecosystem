
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { PageHead, Empty, Pill, Avatar } from './Ui';

export default function Requests({ user }) {
  const [list, setList] = useState(null);
  const [when, setWhen] = useState({});
  const nav = useNavigate();

  const alumni = user?.role === 'alumni';

  const load = async () => {
    try {
      const response = await api.get('/requests/mine');
      setList(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to load mentorship requests:', error);
      setList([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const accept = async (id) => {
    try {
      await api.patch(`/requests/${id}/accept`, {
        scheduledAt: when[id]
      });
      await load();
    } catch (error) {
      console.error('Failed to accept request:', error);
      alert('Could not accept the request. Please try again.');
    }
  };

  const reject = async (id) => {
    try {
      await api.patch(`/requests/${id}/reject`);
      await load();
    } catch (error) {
      console.error('Failed to reject request:', error);
      alert('Could not decline the request. Please try again.');
    }
  };

  const requests = Array.isArray(list) ? list : [];

  return (
    <>
      <PageHead
        title="Mentorship"
        sub={
          alumni
            ? 'Students who asked for your guidance. Accept a request to pick a time and create a Google Meet link.'
            : 'Your requests to alumni and the sessions they scheduled.'
        }
      />

      {list !== null && requests.length === 0 && (
        <Empty>
          {alumni ? (
            'No requests yet. Students will appear here when they ask for your guidance.'
          ) : (
            <>
              You have not asked anyone yet.{' '}
              <Link to="/">Find a mentor</Link> and send your first request.
            </>
          )}
        </Empty>
      )}

      <ul className="rows">
        {requests.map((r) => {
          // Protect against null or incomplete request records
          if (!r) return null;

          const who = alumni ? r.student : r.alumni;

          // Skip requests where the related user profile is missing
          if (!who) {
            console.warn('Skipping request with missing user profile:', r._id);
            return null;
          }

          const name = who.name || who.email || 'Unknown user';

          return (
            <li key={r._id}>
              <Avatar name={name} />

              <div className="grow">
                <div className="flex">
                  <strong>{name}</strong>
                  <Pill s={r.status} />
                </div>

                <p className="muted" style={{ margin: 0 }}>
                  {who.designation || who.email || 'Profile information unavailable'}
                  {who.company && ` at ${who.company}`}
                </p>

                <p style={{ margin: '6px 0' }}>
                  {r.message || ''}
                </p>

                {r.status === 'accepted' && (
                  <div className="flex">
                    <span>
                      Session on{' '}
                      {r.scheduledAt
                        ? new Date(r.scheduledAt).toLocaleString([], {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })
                        : 'a time to be confirmed'}
                    </span>

                    {r.meetLink && (
                      <a
                        className="btn"
                        href={r.meetLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Join Google Meet
                      </a>
                    )}

                    {who._id && (
                      <button
                        className="maroon"
                        onClick={() =>
                          nav(`/call/${who._id}`, {
                            state: { name }
                          })
                        }
                      >
                        Video call in app
                      </button>
                    )}
                  </div>
                )}

                {alumni && r.status === 'pending' && (
                  <div className="flex" style={{ marginTop: 8 }}>
                    <input
                      type="datetime-local"
                      aria-label="Session time"
                      style={{ width: 'auto' }}
                      onChange={(e) =>
                        setWhen((previous) => ({
                          ...previous,
                          [r._id]: e.target.value
                        }))
                      }
                    />

                    <button
                      disabled={!when[r._id]}
                      onClick={() => accept(r._id)}
                    >
                      Accept and schedule
                    </button>

                    <button
                      className="quiet"
                      onClick={() => reject(r._id)}
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

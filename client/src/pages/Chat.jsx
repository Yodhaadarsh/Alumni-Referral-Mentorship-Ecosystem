
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API, api, roomId, tokenStore } from '../api';
import { PageHead, Empty, Avatar } from './Ui';

export default function Chat({ user }) {
  const nav = useNavigate();

  const [peers, setPeers] = useState([]);
  const [peer, setPeer] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const socket = useRef(null);
  const box = useRef(null);

  // Load people with accepted mentorship requests
  useEffect(() => {
    let active = true;

    const loadPeers = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await api.get('/requests/mine');
        const requests = Array.isArray(response.data)
          ? response.data
          : [];

        const map = new Map();

        requests
          .filter(request => request?.status === 'accepted')
          .forEach(request => {
            const person =
              user.role === 'alumni'
                ? request.student
                : request.alumni;

            // Ignore requests with missing user profiles
            if (person?._id && person.name) {
              map.set(person._id, person);
            }
          });

        if (active) setPeers([...map.values()]);
      } catch (err) {
        console.error('Unable to load chat contacts:', err);
        if (active) setError('Unable to load contacts. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPeers();

    return () => {
      active = false;
    };
  }, [user._id, user.role]);

  // Connect to selected person's chat
  useEffect(() => {
    if (!peer?._id || !user?._id) return;

    const room = roomId(user._id, peer._id);
    const connection = io(API, {
      auth: { token: tokenStore.get() }
    });

    socket.current = connection;
    setMsgs([]);

    connection.on('connect', () => {
      connection.emit('join', room);
    });

    connection.on('connect_error', err => {
      console.error('Chat socket connection failed:', err.message);
      setError('Chat connection failed. Please refresh and try again.');
    });

    connection.on('message', message => {
      setMsgs(previous => {
        if (message?._id && previous.some(m => m._id === message._id)) {
          return previous;
        }
        return [...previous, message];
      });
    });

    api.get(`/chat/${room}`)
      .then(response => {
        setMsgs(Array.isArray(response.data) ? response.data : []);
      })
      .catch(err => {
        console.error('Unable to load messages:', err);
        setError('Unable to load messages.');
      });

    return () => {
      connection.disconnect();
      if (socket.current === connection) {
        socket.current = null;
      }
    };
  }, [peer?._id, user?._id]);

  useEffect(() => {
    box.current?.scrollTo(0, box.current.scrollHeight);
  }, [msgs]);

  const send = event => {
    event.preventDefault();

    const messageText = text.trim();

    if (!messageText || !peer?._id || !socket.current?.connected) {
      setError('Chat is not connected. Please try again.');
      return;
    }

    socket.current.emit('message', {
      room: roomId(user._id, peer._id),
      text: messageText
    });

    setText('');
    setError('');
  };

  return (
    <>
      <PageHead
        title="Chat"
        sub="Message the people you are connected with."
      />

      {loading ? (
        <p className="muted">Loading contacts...</p>
      ) : error && !peers.length ? (
        <Empty>{error}</Empty>
      ) : !peers.length ? (
        <Empty>
          Chat opens once a mentor accepts a request.
          {user.role === 'student' && (
            <>
              {' '}
              <Link to="/">Find a mentor</Link> to get started.
            </>
          )}
        </Empty>
      ) : (
        <div className="chatbox">
          <div className="contacts">
            {peers.map(person => (
              <button
                key={person._id}
                className={peer?._id === person._id ? 'on' : ''}
                onClick={() => {
                  setPeer(person);
                  setError('');
                }}
              >
                <Avatar name={person.name} />
                {person.name}
              </button>
            ))}
          </div>

          <div className="thread">
            {peer ? (
              <>
                <div className="thread-head">
                  <strong>{peer.name}</strong>
                  <button
                    className="maroon"
                    onClick={() =>
                      nav(`/call/${peer._id}`, {
                        state: { name: peer.name }
                      })
                    }
                  >
                    Video call
                  </button>
                </div>

                {error && <p className="error">{error}</p>}

                <div className="msgs" ref={box}>
                  {msgs.length ? (
                    msgs.map((message, index) => (
                      <div
                        key={message._id || index}
                        className={`bubble ${
                          String(message.sender?._id || message.sender) ===
                          String(user._id)
                            ? 'me'
                            : ''
                        }`}
                      >
                        {message.text}
                      </div>
                    ))
                  ) : (
                    <p className="none">
                      Say hello to {peer.name}.
                    </p>
                  )}
                </div>

                <form onSubmit={send}>
                  <input
                    aria-label="Message"
                    value={text}
                    onChange={event => setText(event.target.value)}
                    placeholder={`Message ${peer.name}`}
                  />
                  <button type="submit">Send</button>
                </form>
              </>
            ) : (
              <p className="none">Choose someone to start chatting.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

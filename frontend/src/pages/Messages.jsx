import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Messages() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('c');

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingFrom, setTypingFrom] = useState(null);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  const loadConversations = async () => {
    const { data } = await api.get('/messages/conversations');
    setConversations(data);
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    api.get(`/messages/${activeId}`).then(({ data }) => setMessages(data));
  }, [activeId]);

  useEffect(() => {
    if (!socket) return;

    const onNewMessage = ({ conversationId, message }) => {
      if (String(conversationId) === String(activeId)) {
        setMessages((m) => [...m, message]);
      }
      loadConversations();
    };
    const onTyping = ({ conversationId }) => {
      if (String(conversationId) !== String(activeId)) return;
      setTypingFrom(true);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => setTypingFrom(false), 2000);
    };

    socket.on('newMessage', onNewMessage);
    socket.on('typing', onTyping);
    return () => {
      socket.off('newMessage', onNewMessage);
      socket.off('typing', onTyping);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeConvo = conversations.find((c) => String(c._id) === String(activeId));

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConvo || !socket) return;
    socket.emit('sendMessage', { recipientId: activeConvo.otherUser._id, text: text.trim() });
    setText('');
  };

  const handleTyping = () => {
    if (!activeConvo || !socket) return;
    socket.emit('typing', { recipientId: activeConvo.otherUser._id, conversationId: activeId });
  };

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 grid grid-cols-[260px_1fr] gap-5 h-[calc(100vh-120px)]">
      <div className="card overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="text-sm text-muted p-4">
            No conversations yet — visit someone's profile and hit "Message".
          </p>
        ) : (
          conversations.map((c) => (
            <button
              key={c._id}
              onClick={() => setSearchParams({ c: c._id })}
              className={`w-full flex items-center gap-3 p-3 text-left hover:bg-canvas transition-colors ${
                String(activeId) === String(c._id) ? 'bg-indigo-light' : ''
              }`}
            >
              <Avatar user={c.otherUser} size={36} />
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{c.otherUser?.name}</p>
                <p className="text-xs text-muted truncate">{c.lastMessage?.text || 'Say hello 👋'}</p>
              </div>
            </button>
          ))
        )}
      </div>

      <div className="card flex flex-col">
        {!activeConvo ? (
          <div className="flex-1 flex items-center justify-center text-muted text-sm">
            Select a conversation to start chatting.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 p-4 border-b border-line">
              <Avatar user={activeConvo.otherUser} size={32} />
              <span className="font-semibold text-sm">{activeConvo.otherUser?.name}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {messages.map((m) => {
                const mine = String(m.sender._id || m.sender) === String(user.id);
                return (
                  <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <span
                      className={`px-3 py-2 rounded-2xl text-sm max-w-[70%] ${
                        mine ? 'bg-indigo text-white' : 'bg-canvas'
                      }`}
                    >
                      {m.text}
                    </span>
                  </div>
                );
              })}
              {typingFrom && <p className="text-xs text-muted">typing…</p>}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={sendMessage} className="flex gap-2 p-3 border-t border-line">
              <input
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  handleTyping();
                }}
                placeholder="Message…"
                className="input-field"
              />
              <button type="submit" className="btn-primary">
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

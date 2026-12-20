// Live chat for a group or swap room (Socket.IO): messages, typing indicator
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { Avatar } from './ui';
import { fmtDay, fmtTime, sameId } from '../utils';

export default function Chat({ groupId, socket, user, online = [], placeholder = 'Message the group', height = 460 }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState({});
  const box = useRef(null);
  const typingTimer = useRef(null);
  const { error } = useToast();

  useEffect(() => { api.get(`/api/groups/${groupId}/messages`).then(setMessages).catch(error); }, [groupId, error]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [messages, typing]);
  useEffect(() => {
    if (!socket) return undefined;
    const onChat = (m) => {
      if (String(m.group) !== String(groupId)) return;
      setMessages((list) => [...list, m]);
      setTyping((t) => { const n = { ...t }; delete n[m.user._id]; return n; });
    };
    const onTyping = (t) => {
      if (String(t.groupId) !== String(groupId)) return;
      setTyping((cur) => { const n = { ...cur }; if (t.typing) n[t.userId] = t.name; else delete n[t.userId]; return n; });
    };
    socket.on('chat', onChat);
    socket.on('typing', onTyping);
    return () => { socket.off('chat', onChat); socket.off('typing', onTyping); };
  }, [socket, groupId]);

  const send = (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !socket) return;
    socket.emit('chat', { groupId, content }, (r) => r?.error && error(new Error(r.error)));
    socket.emit('typing', { groupId, typing: false });
    setText('');
  };
  const onInput = (e) => {
    setText(e.target.value);
    socket?.emit('typing', { groupId, typing: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket?.emit('typing', { groupId, typing: false }), 1500);
  };

  let lastDay = '';
  let lastUser = '';
  const names = Object.values(typing);
  return (
    <div className="col gap-16">
      <div className="chat-scroll" ref={box} style={{ height }} id="chatBox">
        {messages.length === 0 && <div className="day-chip">No messages yet. Say hi!</div>}
        {messages.map((m) => {
          const day = fmtDay(m.createdAt);
          const showDay = day !== lastDay;
          const mine = sameId(m.user, user._id);
          const showMeta = showDay || lastUser !== String(m.user?._id);
          lastDay = day; lastUser = String(m.user?._id);
          return (
            <div key={m._id} style={{ display: 'contents' }}>
              {showDay && <div className="day-chip">{day}</div>}
              <div className={`msg-wrap ${mine ? 'mine' : ''}`}>
                {!mine && showMeta && <div className="meta">{m.user?.name} · {fmtTime(m.createdAt)}</div>}
                <div className="msg-row">
                  {!mine && (showMeta ? <Avatar user={m.user} size={40} online={online.includes(String(m.user?._id))} /> : <span style={{ width: 40, flex: 'none' }} />)}
                  <div className="bubble">{m.content}</div>
                </div>
                {mine && <div className="meta">{fmtTime(m.createdAt)}</div>}
              </div>
            </div>
          );
        })}
        {names.length > 0 && <div className="row gap-8" style={{ marginLeft: 50 }}><span className="typing-dots"><i /><i /><i /></span><span className="small muted" id="typing">{names.join(', ')} {names.length > 1 ? 'are' : 'is'} typing...</span></div>}
      </div>
      <form className="composer" onSubmit={send} id="chatForm">
        <input placeholder={placeholder} value={text} onChange={onInput} maxLength={2000} autoComplete="off" aria-label="Message" />
        <button className="btn btn-md" aria-label="Send">Send <Send size={18} /></button>
      </form>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserSearch } from '../../hooks/useConversations';
import { useCreateGroup } from '../../hooks/useGroups';

interface UserChip {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export default function CreateGroupDialog({ onClose }: { onClose: () => void }): React.ReactElement {
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<UserChip[]>([]);
  const { data: results = [], isFetching } = useUserSearch(q);
  const { mutate: createGroup, isPending } = useCreateGroup();
  const navigate = useNavigate();

  const handleSelect = (user: UserChip): void => {
    if (!selected.some((s) => s.id === user.id)) {
      setSelected((prev) => [...prev, user]);
    }
    setQ('');
  };

  const handleRemove = (userId: string): void => {
    setSelected((prev) => prev.filter((s) => s.id !== userId));
  };

  const handleCreate = (): void => {
    if (!name.trim() || selected.length === 0 || isPending) return;
    createGroup(
      { name: name.trim(), memberIds: selected.map((s) => s.id) },
      {
        onSuccess: (data) => {
          navigate(`/chat/${data.id}`);
          onClose();
        },
      },
    );
  };

  const filteredResults = results.filter((u) => !selected.some((s) => s.id === u.id));

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)' }} onClick={onClose}>
      <div style={{ background: 'var(--surface-0)', borderRadius: 'var(--radius-md)', width: 400, maxHeight: 540, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 150ms ease' }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 var(--space-3)' }}>Create Group</h2>
          <input
            id="group-name-input"
            autoFocus
            placeholder="Group name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%', padding: '10px var(--space-3)', background: 'var(--bg-message-input)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', marginBottom: 'var(--space-2)' }}
          />
          <input
            id="group-member-search"
            placeholder="Search users to add…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ width: '100%', padding: '10px var(--space-3)', background: 'var(--bg-message-input)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
          />
        </div>

        {/* Selected chips */}
        {selected.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)', padding: 'var(--space-2) var(--space-4)' }}>
            {selected.map((u) => (
              <span key={u.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', background: 'var(--accent-light)', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-size-xs)', color: 'var(--accent)' }}>
                {u.displayName}
                <button onClick={() => handleRemove(u.id)} style={{ fontSize: 12, lineHeight: 1, color: 'var(--accent)', cursor: 'pointer' }}>✕</button>
              </span>
            ))}
          </div>
        )}

        {/* Search results */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {isFetching && <p style={{ padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>Searching…</p>}
          {!isFetching && q.length >= 2 && filteredResults.length === 0 && (
            <p style={{ padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No users found</p>
          )}
          {filteredResults.map((u) => {
            const hue = [...u.displayName].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
            return (
              <button key={u.id} onClick={() => handleSelect({ id: u.id, displayName: u.displayName, avatarUrl: u.avatarUrl })}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-1)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                {u.avatarUrl
                  ? <img src={u.avatarUrl} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
                  : <div style={{ width: 36, height: 36, borderRadius: '50%', background: `hsl(${hue},55%,52%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14 }}>{u.displayName[0]?.toUpperCase()}</div>
                }
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 'var(--font-size-sm)', margin: 0 }}>{u.displayName}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)', margin: 0 }}>@{u.username}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ padding: 'var(--space-3) var(--space-4)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', cursor: 'pointer' }}>Cancel</button>
          <button
            id="create-group-btn"
            onClick={handleCreate}
            disabled={!name.trim() || selected.length === 0 || isPending}
            style={{ padding: '8px 20px', borderRadius: 'var(--radius-md)', background: name.trim() && selected.length > 0 ? 'var(--accent)' : 'var(--surface-2)', color: name.trim() && selected.length > 0 ? '#fff' : 'var(--text-muted)', fontSize: 'var(--font-size-sm)', fontWeight: 600, cursor: name.trim() && selected.length > 0 ? 'pointer' : 'not-allowed', transition: 'background var(--transition-fast)' }}
          >
            {isPending ? 'Creating…' : `Create Group (${selected.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useGroupInfo, useGroupMembers, useAddMember, useRemoveMember } from '../../hooks/useGroups';
import { useUserSearch } from '../../hooks/useConversations';
import { useAuthStore } from '../../store/authStore';
import type { GroupMember } from '../../hooks/useGroups';

// ─── Role badge ───────────────────────────────────────────────────────────────
function RoleBadge({ role }: { role: string }): React.ReactElement | null {
  if (role === 'MEMBER') return null;
  const bg = role === 'OWNER' ? '#f59e0b' : '#3b82f6';
  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 'var(--radius-full)', background: bg, color: '#fff', textTransform: 'uppercase' }}>
      {role}
    </span>
  );
}

// ─── Member row ───────────────────────────────────────────────────────────────
function MemberRow({ member, canRemove, onRemove }: { member: GroupMember; canRemove: boolean; onRemove: () => void }): React.ReactElement {
  const hue = [...member.user.displayName].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const avatar = member.user.profile?.avatarUrl;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-2) var(--space-4)' }}>
      {avatar
        ? <img src={avatar} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
        : <div style={{ width: 36, height: 36, borderRadius: '50%', background: `hsl(${hue},55%,52%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14 }}>{member.user.displayName[0]?.toUpperCase()}</div>
      }
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <span style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)' }}>{member.user.displayName}</span>
          <RoleBadge role={member.role} />
        </div>
        <span style={{ fontSize: 'var(--font-size-xs)', color: member.user.status === 'ONLINE' ? 'var(--accent)' : 'var(--text-muted)' }}>
          {member.user.status === 'ONLINE' ? '● Online' : `@${member.user.username}`}
        </span>
      </div>
      {canRemove && (
        <button onClick={onRemove} style={{ fontSize: 'var(--font-size-xs)', color: '#ef4444', cursor: 'pointer', padding: '4px 8px', borderRadius: 'var(--radius-sm)', transition: 'background var(--transition-fast)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(239,68,68,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
        >Remove</button>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

interface GroupInfoPanelProps {
  groupId: string;
  onClose: () => void;
}

export default function GroupInfoPanel({ groupId, onClose }: GroupInfoPanelProps): React.ReactElement {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const { data: info } = useGroupInfo(groupId);
  const { data: members = [] } = useGroupMembers(groupId);
  const { mutate: addMember } = useAddMember(groupId);
  const { mutate: removeMember } = useRemoveMember(groupId);

  const [showAddMember, setShowAddMember] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const { data: searchResults = [] } = useUserSearch(searchQ);

  const myRole = members.find((m) => m.userId === currentUserId)?.role;
  const canManage = myRole === 'OWNER' || myRole === 'ADMIN';

  const filteredSearch = searchResults.filter(
    (u) => !members.some((m) => m.userId === u.id),
  );

  return (
    <div style={{ width: 320, borderLeft: '1px solid var(--border)', background: 'var(--bg-sidebar)', display: 'flex', flexDirection: 'column', overflow: 'hidden', animation: 'slideInRight 200ms ease', flexShrink: 0 }}>
      {/* Header */}
      <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', minHeight: 60 }}>
        <button onClick={onClose} style={{ fontSize: 18, color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
        <h3 style={{ flex: 1, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Group Info</h3>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Group details */}
        {info && (
          <div style={{ padding: 'var(--space-4)', textAlign: 'center', borderBottom: '1px solid var(--border)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 24, margin: '0 auto var(--space-3)' }}>
              {info.name[0]?.toUpperCase() ?? '?'}
            </div>
            <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px' }}>{info.name}</h2>
            {info.description && <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', margin: 0 }}>{info.description}</p>}
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-2)' }}>
              👥 {info.memberCount} members · Created {new Date(info.createdAt).toLocaleDateString()}
            </p>
          </div>
        )}

        {/* Members list */}
        <div style={{ padding: 'var(--space-3) var(--space-4) var(--space-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Members ({members.length})</span>
            {canManage && (
              <button onClick={() => setShowAddMember(!showAddMember)} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}>
                {showAddMember ? 'Cancel' : '+ Add'}
              </button>
            )}
          </div>
        </div>

        {/* Add member search */}
        {showAddMember && (
          <div style={{ padding: '0 var(--space-4) var(--space-2)' }}>
            <input
              autoFocus
              placeholder="Search users…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              style={{ width: '100%', padding: '8px var(--space-3)', background: 'var(--bg-message-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: 'var(--font-size-xs)' }}
            />
            {filteredSearch.map((u) => (
              <button key={u.id} onClick={() => { addMember(u.id); setSearchQ(''); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '6px var(--space-3)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 'var(--font-size-xs)', color: 'var(--text-primary)', textAlign: 'left' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-1)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                <span style={{ color: 'var(--accent)' }}>+</span> {u.displayName} <span style={{ color: 'var(--text-muted)' }}>@{u.username}</span>
              </button>
            ))}
          </div>
        )}

        {members.map((m) => (
          <MemberRow
            key={m.id}
            member={m}
            canRemove={canManage && m.userId !== currentUserId && m.role !== 'OWNER'}
            onRemove={() => removeMember(m.userId)}
          />
        ))}
      </div>
    </div>
  );
}

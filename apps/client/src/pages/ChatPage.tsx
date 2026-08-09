import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useMessages } from '../hooks/useMessages';
import { useConversationList } from '../hooks/useConversations';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { CLIENT_EVENTS } from '@chatsphere/shared';
import ConversationList from '../components/sidebar/ConversationList';
import ChatWindow from '../components/chat/ChatWindow';
import Composer from '../components/chat/Composer';
import type { ChatMessage } from '../hooks/useMessages';
import type { ConversationPreview } from '../hooks/useConversations';

// Lazy-loaded panels
const GroupInfoPanel = React.lazy(() => import('../components/chat/GroupInfoPanel'));
const ThemePanel = React.lazy(() => import('../components/settings/ThemePanel'));
const BlockUserDialog = React.lazy(() => import('../components/chat/BlockUserDialog'));

// ─── Chat Header ──────────────────────────────────────────────────────────────
function ChatHeader({
  conv,
  isConnected,
  isGroup,
  onToggleGroupInfo,
  onOpenTheme,
  onBlock,
}: {
  conv: ConversationPreview | undefined;
  isConnected: boolean;
  isGroup: boolean;
  onToggleGroupInfo: () => void;
  onOpenTheme: () => void;
  onBlock?: () => void;
}): React.ReactElement {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const name = conv?.name ?? conv?.otherMember?.displayName ?? 'ChatSphere';
  const status = conv?.otherMember?.status;
  const avatarUrl = conv?.avatarUrl ?? conv?.otherMember?.avatarUrl;
  const initials = (name[0] ?? '?').toUpperCase();
  const hue = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;

  return (
    <header style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', background: 'var(--bg-header)', borderBottom: '1px solid var(--border)', minHeight: 60, flexShrink: 0 }}>
      {/* Back on mobile */}
      <button onClick={() => navigate('/')} style={{ display: 'none', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20, padding: 4 }} aria-label="Back" className="mobile-back">←</button>

      {conv ? (
        <>
          {avatarUrl
            ? <img src={avatarUrl} alt={name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
            : <div style={{ width: 40, height: 40, borderRadius: '50%', background: isGroup ? 'var(--accent)' : `hsl(${hue},55%,52%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>{isGroup ? '👥' : initials}</div>
          }
          <div style={{ flex: 1, minWidth: 0, cursor: isGroup ? 'pointer' : 'default' }} onClick={isGroup ? onToggleGroupInfo : undefined}>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontSize: 'var(--font-size-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</p>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: isGroup ? 'var(--text-muted)' : (status === 'ONLINE' ? 'var(--accent)' : 'var(--text-muted)') }}>
              {isGroup ? 'Group · Tap for info' : (status === 'ONLINE' ? '● Online' : 'Offline')}
            </p>
          </div>
        </>
      ) : (
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--accent)', margin: 0 }}>💬 ChatSphere</h1>
          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: isConnected ? 'var(--accent)' : 'var(--text-muted)' }}>
            {user?.displayName} · {isConnected ? '● Connected' : '○ Connecting…'}
          </p>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        {/* Group info button */}
        {isGroup && conv && (
          <button
            id="group-info-btn"
            onClick={onToggleGroupInfo}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 6, borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', transition: 'color var(--transition-fast)' }}
            title="Group info"
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >ℹ️</button>
        )}

        {/* Theme / appearance */}
        <button
          id="theme-settings-btn"
          onClick={onOpenTheme}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 6, borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', transition: 'color var(--transition-fast)' }}
          title="Appearance"
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
        >🎨</button>

        {/* Block user (DM only) */}
        {!isGroup && conv && (
          <button
            id="block-user-btn"
            onClick={onBlock}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 6, borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', transition: 'color var(--transition-fast)' }}
            title="Block user"
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >🚫</button>
        )}

        {/* Logout */}
        <button
          id="logout-btn"
          onClick={async () => { try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } finally { logout(); } }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 6, borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', transition: 'color var(--transition-fast)' }}
          title="Logout"
          onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
        >⏻</button>
      </div>
    </header>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState(): React.ReactElement {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-chat)', gap: 'var(--space-3)' }}>
      <div style={{ fontSize: 72, filter: 'drop-shadow(0 4px 12px rgba(37,211,102,0.3))' }}>💬</div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Welcome to ChatSphere</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', margin: 0 }}>Select a conversation or start a new one</p>
      <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-2)' }}>
        {['🔒 End-to-end encrypted', '⚡ Real-time', '📱 Cross-platform'].map((f) => (
          <span key={f} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', background: 'var(--surface-1)', padding: '4px 10px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)' }}>{f}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Active chat panel ────────────────────────────────────────────────────────
function ActiveChat({ conversationId }: { conversationId: string }): React.ReactElement {
  const { socket } = useSocket();
  const typingUsers = useChatStore((s) => s.typingUsers[conversationId] ?? []);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);

  const {
    messages,
    query,
    sendMessage,
    editMessage,
    deleteMessage,
    markAsRead,
    toggleReaction,
    reactionsMap,
  } = useMessages(conversationId);

  const handleTypingStart = useCallback((): void => {
    socket?.emit(CLIENT_EVENTS.TYPING, conversationId);
  }, [socket, conversationId]);

  const handleTypingStop = useCallback((): void => {
    socket?.emit(CLIENT_EVENTS.STOP_TYPING, conversationId);
  }, [socket, conversationId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
      <ChatWindow
        messages={messages}
        isLoading={query.isFetchingNextPage || query.isLoading}
        hasMore={!!query.hasNextPage}
        onLoadMore={() => void query.fetchNextPage()}
        onEdit={editMessage}
        onDelete={deleteMessage}
        onReply={setReplyTo}
        onRead={markAsRead}
        typingUsers={typingUsers}
        reactionsMap={reactionsMap}
        onReact={toggleReaction}
      />
      <Composer
        onSend={sendMessage}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        disabled={!socket}
        conversationId={conversationId}
      />
    </div>
  );
}

// ─── Root Page ────────────────────────────────────────────────────────────────
export default function ChatPage(): React.ReactElement {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { isConnected } = useSocket();
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen);
  const { data: conversations = [] } = useConversationList();
  const navigate = useNavigate();

  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showThemePanel, setShowThemePanel] = useState(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);

  const activeConv = conversations.find((c) => c.id === conversationId);
  const isGroup = activeConv?.type === 'GROUP';
  const otherUser = activeConv?.otherMember;

  // Apply theme on mount
  const applyTheme = useUIStore((s) => s.applyTheme);
  useEffect(() => { applyTheme(); }, [applyTheme]);

  // Close group info when switching conversations
  useEffect(() => { setShowGroupInfo(false); }, [conversationId]);

  return (
    <div style={{ display: 'flex', height: '100dvh', overflow: 'hidden', background: 'var(--bg-app)' }}>
      {/* Sidebar */}
      <aside style={{ width: isSidebarOpen ? 380 : 0, minWidth: isSidebarOpen ? 300 : 0, display: 'flex', flexDirection: 'column', background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border)', overflow: 'hidden', transition: 'width var(--transition-base)', flexShrink: 0 }}>
        {/* Sidebar header */}
        <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--bg-header)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 60 }}>
          <h1 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--accent)', margin: 0 }}>💬 ChatSphere</h1>
          <span style={{ fontSize: 'var(--font-size-xs)', color: isConnected ? 'var(--accent)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isConnected ? 'var(--accent)' : 'var(--text-muted)', display: 'inline-block' }} />
            {isConnected ? 'Online' : 'Connecting…'}
          </span>
        </div>
        <ConversationList activeId={conversationId} onSelect={(id) => navigate(`/chat/${id}`)} />
      </aside>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <ChatHeader
          conv={activeConv}
          isConnected={isConnected}
          isGroup={isGroup}
          onToggleGroupInfo={() => setShowGroupInfo((p) => !p)}
          onOpenTheme={() => setShowThemePanel(true)}
          onBlock={() => setShowBlockDialog(true)}
        />

        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          {conversationId ? (
            <ActiveChat key={conversationId} conversationId={conversationId} />
          ) : (
            <EmptyState />
          )}

          {/* Group info panel */}
          {showGroupInfo && conversationId && isGroup && (
            <React.Suspense fallback={null}>
              <GroupInfoPanel groupId={conversationId} onClose={() => setShowGroupInfo(false)} />
            </React.Suspense>
          )}
        </div>
      </div>

      {/* Theme customization modal */}
      {showThemePanel && (
        <React.Suspense fallback={null}>
          <ThemePanel onClose={() => setShowThemePanel(false)} />
        </React.Suspense>
      )}
      {/* Block user dialog */}
      {showBlockDialog && otherUser && (
        <React.Suspense fallback={null}>
          <BlockUserDialog
            userName={otherUser.displayName}
            onConfirm={async () => {
              try {
                const { apiClient } = await import('../lib/apiClient');
                await apiClient.post(`/moderation/users/${otherUser.id}/block`);
              } finally { setShowBlockDialog(false); }
            }}
            onCancel={() => setShowBlockDialog(false)}
          />
        </React.Suspense>
      )}
    </div>
  );
}

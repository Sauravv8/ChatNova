import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

const SERVER_URL = import.meta.env['VITE_SERVER_URL'] ?? 'http://localhost:4000';

// Module-level singleton so the socket is shared across hook calls
let socketInstance: Socket | null = null;

export function useSocket(): { socket: Socket | null; isConnected: boolean } {
  const accessToken = useAuthStore((s) => s.accessToken);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      // Disconnect on logout
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
      }
      setIsConnected(false);
      return;
    }

    // Reuse or create singleton
    if (!socketInstance) {
      socketInstance = io(SERVER_URL, {
        auth: { token: accessToken },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
      });
    } else {
      // Update auth token (e.g. after silent refresh)
      socketInstance.auth = { token: accessToken };
      if (!socketInstance.connected) socketInstance.connect();
    }

    socketRef.current = socketInstance;

    const onConnect = (): void => setIsConnected(true);
    const onDisconnect = (): void => setIsConnected(false);

    socketInstance.on('connect', onConnect);
    socketInstance.on('disconnect', onDisconnect);

    // Sync initial state
    setIsConnected(socketInstance.connected);

    return () => {
      socketInstance?.off('connect', onConnect);
      socketInstance?.off('disconnect', onDisconnect);
    };
  }, [accessToken, isAuthenticated]);

  return { socket: socketRef.current, isConnected };
}

/** Get the raw socket instance outside of React (e.g. in event handlers) */
export function getSocket(): Socket | null {
  return socketInstance;
}

import { io, Socket } from 'socket.io-client';
import { getAdminToken } from './api';

function resolveSocketUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocalhost) {
      if (hostname.endsWith('nexgate.co.in')) {
        return 'https://nexgate.co.in';
      }
      return window.location.origin;
    }
  }

  let url = (import.meta.env.VITE_SOCKET_URL || 'https://nexgate.co.in').trim();
  if (url.endsWith('/')) {
    url = url.slice(0, -1);
  }
  if (url.startsWith('http://') && !url.includes('localhost') && !url.includes('127.0.0.1')) {
    url = url.replace(/^http:\/\//, 'https://');
  }
  return url;
}

const SOCKET_URL = resolveSocketUrl();

let socket: Socket | null = null;

export function initAdminSocket(
  onActivityEvent?: (event: any) => void,
  onRegistrationEvent?: (event: any) => void
) {
  const token = getAdminToken();
  if (!token) {
    return null;
  }

  if (socket && socket.connected) {
    if (onActivityEvent) {
      socket.off('admin:visitor_activity');
      socket.on('admin:visitor_activity', onActivityEvent);
    }
    if (onRegistrationEvent) {
      socket.off('admin:registration_request');
      socket.off('admin:registration_updated');
      socket.on('admin:registration_request', onRegistrationEvent);
      socket.on('admin:registration_updated', onRegistrationEvent);
    }
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
  });

  socket.on('connect', () => {
    console.log('[AdminSocket] Connected securely to Socket.IO Server:', socket?.id);
  });

  socket.on('connect_error', (err) => {
    console.warn('[AdminSocket] Socket connection error:', err.message);
  });

  if (onActivityEvent) {
    socket.on('admin:visitor_activity', (data) => {
      console.log('[AdminSocket] Realtime visitor activity event (Strictly No Photo):', data);
      onActivityEvent(data);
    });
  }

  if (onRegistrationEvent) {
    socket.on('admin:registration_request', (data) => {
      console.log('[AdminSocket] Realtime new resident registration:', data);
      onRegistrationEvent(data);
    });
    socket.on('admin:registration_updated', (data) => {
      console.log('[AdminSocket] Realtime registration update:', data);
      onRegistrationEvent(data);
    });
  }

  return socket;
}

export function disconnectAdminSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}


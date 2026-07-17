import React from 'react';
import { useSocket } from '../context/SocketContext';

export default function SocketDebug() {
  const { socket, connected } = useSocket();
  return (
    <div style={{ padding: 8, background: '#f0f0f0', fontSize: 12 }}>
      <strong>Socket Status:</strong> {connected ? 'Connected' : 'Disconnected'}<br />
      <strong>Socket ID:</strong> {socket && socket.id ? socket.id : 'N/A'}
    </div>
  );
} 
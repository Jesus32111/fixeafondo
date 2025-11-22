import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const API_URL = 'http://localhost:3001';

export const useSocket = (userId: number | undefined): Socket | null => {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const newSocket = io(API_URL, {
      transports: ['websocket'],
      autoConnect: false,
    });

    newSocket.connect();
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket && userId) {
      // Registrar el ID del usuario con el socket
      socket.emit('registerUser', userId);
    }
  }, [socket, userId]);

  return socket;
};

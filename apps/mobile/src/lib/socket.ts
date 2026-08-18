import { io, Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import { getBaseHost } from './api';

let socket: Socket | null = null;

export const getSocket = async (): Promise<Socket> => {
  if (!socket) {
    const token = (await SecureStore.getItemAsync('accessToken')) || (await SecureStore.getItemAsync('token'));
    const host = getBaseHost();
    socket = io(host, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
    });

    socket.on('connect', () => {
      console.log('Mobile connected to WebSocket server:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('Mobile disconnected from WebSocket:', reason);
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};


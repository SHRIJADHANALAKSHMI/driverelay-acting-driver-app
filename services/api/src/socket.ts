import { Server, Socket } from 'socket.io';
import http from 'http';
import jwt from 'jsonwebtoken';
import { config } from './config/env.js';

let socketServer: Server | null = null;

export function emitUserNotification(userId: string, payload: Record<string, unknown>) {
  socketServer?.to(`user_${userId}`).emit('dispatch:offer', payload);
}

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    roles: string[];
  };
}

export function initSocket(server: http.Server) {
  const io = new Server(server, {
    cors: {
      origin: config.cors.origin,
      methods: ['GET', 'POST']
    }
  });

  // Authentication Middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    try {
      const decoded = jwt.verify(token, config.auth.jwtSecret) as any;
      socket.user = {
        id: decoded.userId,
        roles: decoded.roles,
      };
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`Socket connected: ${socket.id} (User: ${socket.user?.id})`);
    if (socket.user?.id) socket.join(`user_${socket.user.id}`);

    // Join a specific booking tracking room
    socket.on('join_trip', (bookingId: string) => {
      socket.join(`trip_${bookingId}`);
      console.log(`User ${socket.user?.id} joined room: trip_${bookingId}`);
    });

    // Leave a specific booking tracking room
    socket.on('leave_trip', (bookingId: string) => {
      socket.leave(`trip_${bookingId}`);
    });

    // Driver emits location update
    socket.on('driver_location_update', (data: { bookingId: string, lat: number, lng: number, heading?: number, speed?: number }) => {
      // In a real production app, we would validate that this user is actually the assigned driver
      // and we would save this to `tripLocations` table in TiDB either immediately or in batches.
      
      // For real-time tracking, broadcast to the room immediately
      io.to(`trip_${data.bookingId}`).emit('location_updated', {
        lat: data.lat,
        lng: data.lng,
        heading: data.heading,
        speed: data.speed,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  socketServer = io;
  return io;
}

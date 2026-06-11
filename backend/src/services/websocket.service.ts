import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';

export class WebSocketService {
  private static io: SocketIOServer | null = null;
  private static showActiveUsers: Record<string, number> = {};

  /**
   * Initializes the Socket.IO server.
   */
  static init(server: HttpServer, allowedOrigins: string): SocketIOServer {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });

    this.io.on('connection', (socket: Socket) => {
      console.log(`Socket client connected: ${socket.id}`);

      socket.on('join_show', (payload: { showId: string }) => {
        const { showId } = payload;
        if (!showId) return;

        socket.join(`show:${showId}`);
        
        // Track active users
        this.showActiveUsers[showId] = (this.showActiveUsers[showId] || 0) + 1;
        
        // Broadcast updated active user count in this show
        this.broadcastActiveUsers(showId);
        console.log(`Socket ${socket.id} joined show room: show:${showId}`);
      });

      socket.on('leave_show', (payload: { showId: string }) => {
        const { showId } = payload;
        if (!showId) return;

        socket.leave(`show:${showId}`);
        
        // Track active users
        if (this.showActiveUsers[showId]) {
          this.showActiveUsers[showId] = Math.max(0, this.showActiveUsers[showId] - 1);
        }
        
        this.broadcastActiveUsers(showId);
        console.log(`Socket ${socket.id} left show room: show:${showId}`);
      });

      socket.on('disconnecting', () => {
        // Find which rooms this socket was in and decrement counts
        for (const room of socket.rooms) {
          if (room.startsWith('show:')) {
            const showId = room.split(':')[1];
            if (showId && this.showActiveUsers[showId]) {
              this.showActiveUsers[showId] = Math.max(0, this.showActiveUsers[showId] - 1);
              // Defer broadcast slightly to handle standard disconnect cleanly
              setTimeout(() => this.broadcastActiveUsers(showId), 100);
            }
          }
        }
      });

      socket.on('disconnect', () => {
        console.log(`Socket client disconnected: ${socket.id}`);
      });
    });

    return this.io;
  }

  /**
   * Broadcasts to room: show:{showId} that seats are temporarily locked.
   */
  static broadcastSeatLock(showId: string, seatIds: string[], userId: string, expiresAt: number): void {
    if (!this.io) return;
    this.io.to(`show:${showId}`).emit('seats_locked', {
      showId,
      seatIds,
      userId,
      expiresAt,
    });
  }

  /**
   * Broadcasts to room: show:{showId} that seats are released.
   */
  static broadcastSeatRelease(showId: string, seatIds: string[]): void {
    if (!this.io) return;
    this.io.to(`show:${showId}`).emit('seats_released', {
      showId,
      seatIds,
    });
  }

  /**
   * Broadcasts to room: show:{showId} that seats are permanently booked.
   */
  static broadcastSeatBooked(showId: string, seatIds: string[]): void {
    if (!this.io) return;
    this.io.to(`show:${showId}`).emit('seats_booked', {
      showId,
      seatIds,
    });
  }

  /**
   * Helper to broadcast dynamic room visitor count.
   */
  private static broadcastActiveUsers(showId: string): void {
    if (!this.io) return;
    const count = this.showActiveUsers[showId] || 0;
    this.io.to(`show:${showId}`).emit('active_viewers', {
      showId,
      count,
    });
    // Also emit globally for admin dashboard
    this.io.emit('admin_live_users_update', {
      globalCount: Object.values(this.showActiveUsers).reduce((a, b) => a + b, 0),
      roomCounts: this.showActiveUsers,
    });
  }

  /**
   * Exposes global active users across all rooms.
   */
  static getGlobalActiveUsersCount(): number {
    return Object.values(this.showActiveUsers).reduce((a, b) => a + b, 0);
  }
}

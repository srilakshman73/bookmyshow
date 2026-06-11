import '../styles/globals.css';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import Navbar from '../components/Navbar';
import React from 'react';

export const metadata = {
  title: 'BookMyShow RT - Live Ticketing Platform',
  description: 'Enterprise-grade real-time seat booking system',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <SocketProvider>
            <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
              <Navbar />
              <main style={{ flexGrow: 1, padding: '0 32px 48px 32px', maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
                {children}
              </main>
            </div>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

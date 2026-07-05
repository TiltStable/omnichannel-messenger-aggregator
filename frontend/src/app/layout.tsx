import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Омниканальный сервис',
  description: 'Единый интерфейс переписки с клиентами в мессенджерах',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from 'next';
import { ConfigProvider, theme, App } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import '@ant-design/v5-patch-for-react-19';
import './globals.css';

export const metadata: Metadata = {
  title: 'Счета',
  description: 'Обмен счетами между админом и бухгалтером',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <ConfigProvider 
          locale={ruRU}
          theme={{ algorithm: theme.defaultAlgorithm }}
        >
          <App>
            {children}
          </App>
        </ConfigProvider>
      </body>
    </html>
  );
}
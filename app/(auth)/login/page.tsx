'use client';

import { useState } from 'react';
import { Button, Card, Input, Form, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAuthStore, type Role } from '@/store/auth';

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);

  async function onFinish(values: { username: string; password: string }) {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        message.error('Неверный логин или пароль');
        return;
      }

      const data = await res.json();
      login(values.username, values.password, data.role as Role);
      // Клиентский роутер — БЕЗ полной перезагрузки (иначе zustand сотрётся)
      router.replace('/outgoing');
    } catch {
      message.error('Сервер недоступен');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <Card title="Счета — вход" style={{ width: 360, borderRadius: 10 }}>
        <Form onFinish={onFinish} layout="vertical">
          <Form.Item name="username" rules={[{ required: true, message: 'Обязательное поле' }]}>
            <Input prefix={<UserOutlined />} placeholder="Логин" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Обязательное поле' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Пароль" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}
            style={{ background: '#52c41a', borderColor: '#52c41a' }}>
            Войти
          </Button>
        </Form>
      </Card>
    </div>
  );
}
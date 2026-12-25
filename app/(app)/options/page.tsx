'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Empty, List, Modal, Spin, Switch, Tooltip, message, App } from 'antd';
import { DownloadOutlined, DeleteOutlined, LogoutOutlined, EyeOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAuthStore, authHeaders } from '@/store/auth';
import type { RequisiteDTO } from '@/types';

export default function OptionsPage() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const { modal, message: messageApi } = App.useApp();
  const [requisites, setRequisites] = useState<RequisiteDTO[] | null>(null);
  const [darkMode, setDarkMode] = useState(false); // задел

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/requisites', { headers: authHeaders() });
      if (res.ok) setRequisites((await res.json()).items ?? []);
    } catch { /* тихо */ }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function uploadRequisite(file: File) {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/requisites', { method: 'POST', headers: authHeaders(), body: form });
    if (res.ok) { messageApi.success('Загружено'); load(); }
    else messageApi.error('Ошибка загрузки');
  }

  async function viewFile(f: RequisiteDTO['file']) {
    const res = await fetch(`/api/files/${f._id}`, { method: 'POST', headers: authHeaders() });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (f.mime_type.startsWith('image/')) window.open(url, '_blank');
    else {
      const a = document.createElement('a');
      a.href = url;
      a.download = f.original_name;
      a.click();
    }
  }

  function confirmLogout() {
    modal.confirm({
      title: 'Выйти?',
      okText: 'Выйти', cancelText: 'Отмена',
      onOk() {
        logout();
        router.replace('/login');
      },
    });
  }

  return (
    <div style={{ padding: 16, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {/* Реквизиты */}
      <fieldset style={{ flex: 2, minWidth: 320, border: '1px solid #e8e8e8', borderRadius: 10, background: '#fff', padding: 16 }}>
        <legend style={{ paddingLeft: 8, fontWeight: 600 }}>Реквизиты</legend>
        {!requisites ? (
          <div style={{ textAlign: 'center', padding: 20 }}><Spin /></div>
        ) : requisites.length === 0 ? (
          <Empty description="Файлов реквизитов нет" />
        ) : (
          <List
            dataSource={requisites}
            renderItem={(r) => (
              <List.Item
                actions={[
                  <Tooltip title="Посмотреть / скачать" key="v">
                    <Button size="small" icon={<EyeOutlined />} onClick={() => viewFile(r.file)} />
                  </Tooltip>,
                  <Tooltip title="Удалить" key="d">
                    <Button size="small" danger icon={<DeleteOutlined />}
                      onClick={() => {
                        modal.confirm({
                          title: 'Удалить файл?',
                          okText: 'Удалить', cancelText: 'Отмена', okButtonProps: { danger: true },
                          async onOk() {
                            const res = await fetch(`/api/requisites/${r._id}`, { method: 'DELETE', headers: authHeaders() });
                            if (res.ok) { messageApi.success('Удалено'); load(); }
                          },
                        });
                      }} />
                  </Tooltip>,
                ]}
              >
                <List.Item.Meta
                  title={r.file?.original_name ?? 'файл'}
                  description={`${r.file ? (r.file.size / 1024).toFixed(0) + ' КБ' : ''} · ${new Date(r.uploaded_at).toLocaleDateString('ru-RU')}`}
                />
              </List.Item>
            )}
          />
        )}
        <label className="ant-upload ant-upload-btn" style={{ 
          marginTop: 8,
          padding: '10px 20px',
          background: '#1677ff',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          cursor: 'pointer',
          display: 'inline-block',
          fontWeight: 500
        }}>
          <input type="file" style={{ display: 'none' }}
            accept=".jpg,.jpeg,.png,.webp,.gif,.pdf"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadRequisite(f);
              e.target.value = '';
            }} />
          📁 Загрузить файл реквизитов
        </label>
      </fieldset>

      {/* Настройки */}
      <fieldset style={{ flex: 1, minWidth: 260, border: '1px solid #e8e8e8', borderRadius: 10, background: '#fff', padding: 16 }}>
        <legend style={{ paddingLeft: 8, fontWeight: 600 }}>Настройки</legend>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Тёмная тема (задел)</span>
            <Switch checked={darkMode} onChange={setDarkMode} disabled />
          </div>
          <Button danger icon={<LogoutOutlined />} block onClick={confirmLogout}>
            Выйти
          </Button>
        </div>
      </fieldset>
    </div>
  );
}
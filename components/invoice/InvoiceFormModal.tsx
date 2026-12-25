'use client';

import { useEffect, useState } from 'react';
import { Modal, Button, Input, Table, Tooltip, message, App } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { FileDropzone } from './FileDropzone';
import { authHeaders } from '@/store/auth';
import type { OutgoingInvoiceDTO, IncomingInvoiceDTO } from '@/types';

interface Position { name: string; quantity: string; price: string }

interface Props {
  open: boolean;
  kind: 'outgoing' | 'incoming';
  invoice?: OutgoingInvoiceDTO | IncomingInvoiceDTO | null;
  onCancel: () => void;
  onSaved: () => void;
}

export function InvoiceFormModal({ open, kind, invoice, onCancel, onSaved }: Props) {
  const { message: messageApi } = App.useApp();
  const isOut = kind === 'outgoing';
  const [recipient, setRecipient] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [positions, setPositions] = useState<Position[]>([{ name: '', quantity: '1', price: '' }]);
  const [files, setFiles] = useState<File[]>([]);
  const [touched, setTouched] = useState(false); // валидация после нажатия Сохранить
  const [saving, setSaving] = useState(false);

  const [existingFiles, setExistingFiles] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      setTouched(false);
      setFiles([]);
      setExistingFiles([]);
      
      // Загружаем существующие файлы если редактируем
      if (invoice) {
        fetch(`/api/${kind}/${invoice._id}`, { headers: authHeaders() })
          .then(r => r.ok ? r.json() : null)
          .then(data => {
            if (data?.files) setExistingFiles(data.files);
          })
          .catch(() => {});
      }
      
      if (invoice && !isOut) {
        setDescription((invoice as IncomingInvoiceDTO).description ?? '');
        const a = (invoice as IncomingInvoiceDTO).amount;
        setAmount(a != null ? String(a) : '');
      } else if (invoice && isOut) {
        setRecipient((invoice as OutgoingInvoiceDTO).recipient);
        setPositions((invoice as OutgoingInvoiceDTO).positions.map((p) => ({ ...p })));
      } else {
        setRecipient('');
        setDescription('');
        setAmount('');
        setPositions([{ name: '', quantity: '1', price: '' }]);
      }
    }
  }, [open, invoice, isOut, kind]);

  const total = positions.reduce((s, p) => s + Number(p.quantity || 0) * Number(p.price || 0), 0);

  // Валидация после нажатия Сохранить: исходящие — recipient + позиция; входящие при создании — файл
  const errors = {
    recipient: touched && isOut && !recipient.trim() ? 'Обязательное поле' : '',
    positions: touched && isOut && positions.every((p) => !p.name.trim()) ? 'Добавь минимум одну позицию' : '',
    files: touched && !isOut && !invoice && files.length === 0 ? 'Нужен минимум 1 файл счёта' : '',
  };
  /** Загрузка файлов multipart-запросом после создания счёта */
  async function uploadFiles(invoiceId: string) {
    if (files.length === 0) return true;
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    const res = await fetch(`/api/${kind}/${invoiceId}/files`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    if (!res.ok) {
      messageApi.error('Счёт сохранён, но файлы не загрузились');
      return false;
    }
    return true;
  }

  async function save() {
    setTouched(true);
    if (!canSave) return;
    setSaving(true);
    try {
      let invoiceId: string;

      if (isOut) {
        const body = { recipient: recipient.trim(), positions: positions.filter((p) => p.name.trim()) };
        const url = invoice ? `/api/outgoing/${invoice._id}` : '/api/outgoing';
        const res = await fetch(url, {
          method: invoice ? 'PATCH' : 'POST',
          headers: { ...authHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const e = await res.json().catch(() => ({}));
          messageApi.error(e.error ?? 'Ошибка сохранения');
          return;
        }
        invoiceId = (await res.json())._id;
      } else {
        if (invoice) {
          const res = await fetch(`/api/incoming/${invoice._id}`, {
            method: 'PATCH',
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ description, amount: amount ? Number(amount) : null }),
          });
          if (!res.ok) { messageApi.error('Ошибка сохранения'); return; }
          invoiceId = invoice._id;
        } else {
          const res = await fetch('/api/incoming', {
            method: 'POST',
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ description, amount: amount ? Number(amount) : null }),
          });
          if (!res.ok) { messageApi.error('Ошибка создания'); return; }
          invoiceId = (await res.json())._id;
        }
      }

      const ok = await uploadFiles(invoiceId);
      if (!ok) return;

      messageApi.success('Счёт сохранён');
      onSaved();
      onCancel();
    } finally {
      setSaving(false);
    }
  }
  const canSave = isOut
    ? !!recipient.trim() && positions.some((p) => p.name.trim())
    : !!invoice || files.length > 0;

  function updatePosition(i: number, field: keyof Position, value: string) {
    setPositions((prev) => prev.map((p, j) => (j === i ? { ...p, [field]: value } : p)));
  }

  const positionColumns = [
    {
      title: 'Название', dataIndex: 'name',
      render: (_: unknown, __: Position, i: number) => (
        <Input size="small" value={positions[i]?.name ?? ''} status={errors.positions ? 'error' : undefined}
          onChange={(e) => updatePosition(i, 'name', e.target.value)} />
      ),
    },
    {
      title: 'Кол-во', dataIndex: 'quantity', width: 90,
      render: (_: unknown, __: Position, i: number) => (
        <Input size="small" className="num" value={positions[i]?.quantity ?? ''}
          onChange={(e) => updatePosition(i, 'quantity', e.target.value)} />
      ),
    },
    {
      title: 'Цена', dataIndex: 'price', width: 120,
      render: (_: unknown, __: Position, i: number) => (
        <Input size="small" className="num" value={positions[i]?.price ?? ''}
          onChange={(e) => updatePosition(i, 'price', e.target.value)} />
      ),
    },
    {
      title: 'Сумма', key: 'sum', width: 110, align: 'right' as const,
      render: (_: unknown, __: Position, i: number) => (
        <span className="num">{(Number(positions[i]?.quantity || 0) * Number(positions[i]?.price || 0)).toLocaleString('ru-RU')}</span>
      ),
    },
    {
      title: '', key: 'del', width: 40,
      render: (_: unknown, __: Position, i: number) => (
        <Tooltip title="Убрать позицию">
          <Button size="small" type="text" danger icon={<DeleteOutlined />}
            disabled={positions.length <= 1}
            onClick={() => setPositions((prev) => prev.filter((_, j) => j !== i))} />
        </Tooltip>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      title={isOut ? (invoice ? 'Изменить счёт' : 'Новый счёт') : (invoice ? 'Изменить счёт' : 'Новый входящий счёт')}
      onCancel={onCancel}
      centered
      width={640}
      styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button type="primary" style={{ background: '#52c41a', borderColor: '#52c41a' }}
            loading={saving} disabled={!canSave} onClick={save}>
            Сохранить
          </Button>
          <Button danger onClick={onCancel}>Отмена</Button>
        </div>
      }
    >
      {isOut ? (
        <>
          <div style={{ marginBottom: 8 }}>
            <label>Кому *</label>
            <Input.TextArea rows={2} value={recipient} status={errors.recipient ? 'error' : undefined}
              onChange={(e) => setRecipient(e.target.value)} placeholder="ООО Ромашка" />
            {errors.recipient && <span style={{ color: '#ff4d4f', fontSize: 12 }}>{errors.recipient}</span>}
          </div>

          <Table
            dataSource={positions.map((p, i) => ({ ...p, _key: String(i) }))}
            columns={positionColumns}
            rowKey="_key"
            pagination={false}
            size="small"
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={3}><b>Итого</b></Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right"><b className="num">{total.toLocaleString('ru-RU')} ₽</b></Table.Summary.Cell>
                <Table.Summary.Cell index={2} />
              </Table.Summary.Row>
            )}
          />
          {errors.positions && <span style={{ color: '#ff4d4f', fontSize: 12 }}>{errors.positions}</span>}

          <Button icon={<PlusOutlined />} style={{ marginTop: 8 }}
            onClick={() => setPositions((prev) => [...prev, { name: '', quantity: '1', price: '' }])}>
            Добавить позицию
          </Button>
        </>
      ) : (
        <>
          <div style={{ marginBottom: 8 }}>
            <label>Описание</label>
            <Input.TextArea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div style={{ marginBottom: 8 }}>
            <label>Сумма ( необязательно )</label>
            <Input className="num" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
          </div>
        </>
      )}

      {/* Существующие файлы при редактировании */}
      {existingFiles.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: '#fafafa', borderRadius: 8 }}>
          <label style={{ fontWeight: 600 }}>Прикреплённые файлы ({existingFiles.length})</label>
          {existingFiles.map((f: any) => (
            <div key={f._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid #eee' }}>
              <span style={{ flex: 1, fontSize: 13 }}>{f.original_name}</span>
              <Button size="small" onClick={async () => {
                // Картинка — модалка с превью, PDF — новая вкладка
                const res = await fetch(`/api/files/${f._id}`, { method: 'POST', headers: authHeaders() });
                if (!res.ok) return;
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                if (f.mime_type.startsWith('image/')) {
                  // Открываем картинку в новой вкладке (можно сделать модалку позже)
                  window.open(url, '_blank');
                } else {
                  // PDF или другой документ — скачиваем
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = f.original_name;
                  a.click();
                }
              }}>Просмотр</Button>
              <Button size="small" danger onClick={async () => {
                if (!confirm('Удалить файл?')) return;
                const res = await fetch(`/api/files/${f._id}`, { method: 'DELETE', headers: authHeaders() });
                if (res.ok) { 
                  messageApi.success('Файл удалён'); 
                  setExistingFiles(prev => prev.filter(x => x._id !== f._id));
                  onSaved(); 
                }
              }}>Удалить</Button>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <label>{isOut ? 'Файлы счёта (можно вставить Ctrl+V)' : 'Файлы счёта * (можно вставить Ctrl+V)'}</label>
        <FileDropzone files={files} onChange={setFiles} max={10} />
        {errors.files && <span style={{ color: '#ff4d4f', fontSize: 12 }}>{errors.files}</span>}
      </div>
    </Modal>
  );
}
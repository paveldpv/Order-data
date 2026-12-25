'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Empty, Input, Pagination, Spin, message } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { InvoiceCard } from '@/components/invoice/InvoiceCard';
import { InvoiceFormModal } from '@/components/invoice/InvoiceFormModal';
import { authHeaders } from '@/store/auth';
import type { OutgoingInvoiceDTO, Paginated } from '@/types';

export default function OutgoingPage() {
  const [data, setData] = useState<Paginated<OutgoingInvoiceDTO> | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OutgoingInvoiceDTO | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams({ page: String(page) });
      if (q) sp.set('q', q);
      if (status) sp.set('status', status);
      const res = await fetch(`/api/outgoing?${sp}`, { headers: authHeaders() });
      if (res.status === 401) {
        message.error('Неверный логин или пароль');
        return;
      }
      if (res.ok) setData(await res.json());
    } catch {
      message.error('Сервер недоступен');
    }
  }, [page, q, status]);

  useEffect(() => { 
    void load(); 
  }, [load]);

  // Debounce 400мс для поиска
  function onSearchChange(value: string) {
    setQ(value);
    setPage(1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(), 400);
  }

  return (
    <div style={{ padding: 16 }}>
      <fieldset style={{ border: '1px solid #e8e8e8', borderRadius: 10, background: '#fff', padding: 16 }}>
        <legend style={{ paddingLeft: 8, fontWeight: 600 }}>Счета на оплату</legend>

        <div className="fieldset-header" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 250 }}>
            <Input
              placeholder="Поиск: получатель, позиция..."
              prefix={<SearchOutlined />}
              value={q}
              onChange={(e) => onSearchChange(e.target.value)}
              allowClear
            />
            <Button onClick={() => { setStatus(status === '' ? 'created' : status === 'created' ? 'invoiced' : status === 'invoiced' ? 'paid' : ''); }}
              title="Фильтр по статусу">
              {status === '' ? 'Все' : status === 'created' ? 'Созданные' : status === 'invoiced' ? 'Выставленные' : 'Оплаченные'}
            </Button>
          </div>
          <span>Всего: <b className="num">{data?.total ?? 0}</b></span>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true); }}>
            Создать счёт
          </Button>
        </div>

        {!data ? (
          <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
        ) : data.items.length === 0 ? (
          <Empty description="Счетов пока нет">
            <Button type="primary" onClick={() => { setEditing(null); setModalOpen(true); }}>
              Создать первый счёт
            </Button>
          </Empty>
        ) : (
          <>
            <div className="cards-grid">
              {data.items.map((inv) => (
                <InvoiceCard key={inv._id} invoice={inv} kind="outgoing"
                  onChanged={() => load()}
                  onEdit={() => { setEditing(inv); setModalOpen(true); }} />
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <Pagination current={page} total={data.total} pageSize={20}
                onChange={(p) => setPage(p)} showSizeChanger={false} />
            </div>
          </>
        )}
      </fieldset>

      <InvoiceFormModal
        open={modalOpen}
        kind="outgoing"
        invoice={editing}
        onCancel={() => setModalOpen(false)}
        onSaved={() => load()}
      />
    </div>
  );
}
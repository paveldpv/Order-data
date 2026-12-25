'use client';

import { useState } from 'react';
import { Badge, Button, Input, Tooltip, Modal, message, App, Spin } from 'antd';
import {
  EditOutlined, DeleteOutlined, CheckCircleOutlined,
  EyeOutlined, DownloadOutlined, FolderOpenOutlined, MessageOutlined,
} from '@ant-design/icons';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { authHeaders } from '@/store/auth';
import { useInvoiceData } from './useInvoiceData';
import type { OutgoingInvoiceDTO, IncomingInvoiceDTO } from '@/types';

const STATUS_LABEL: Record<string, string> = {
  created: 'Создан', invoiced: 'Выставлен', paid: 'Оплачен', new: 'Новый',
};

interface Props {
  invoice: OutgoingInvoiceDTO | IncomingInvoiceDTO;
  kind: 'outgoing' | 'incoming';
  onChanged: () => void;
  onEdit?: () => void;
}

export function InvoiceCard({ invoice, kind, onChanged, onEdit }: Props) {
  const { modal, message: messageApi } = App.useApp();
  const [filesOpen, setFilesOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const { files, comments, loadFiles, loadComments, openFile } = useInvoiceData(invoice._id, kind);

  // Взаимоисключающие раскрывашки: открыл одну — другая закрылась
  async function toggleFiles() {
    if (!filesOpen) {
      setLoadingFiles(true);
      await loadFiles();
      setLoadingFiles(false);
    }
    setFilesOpen((v) => !v);
    setCommentsOpen(false);
  }
  function toggleComments() {
    setCommentsOpen((v) => !v);
    setFilesOpen(false);
    if (!commentsOpen) loadComments();
  }

  async function handleView(f: import('@/types').FileDTO) {
    if (f.mime_type.startsWith('image/')) {
      const url = await openFile(f, 'preview');
      if (url) setPreviewUrl(url);
    } else {
      // PDF → новая вкладка
      await openFile(f, 'tab');
    }
  }

  async function addComment() {
    if (!commentText.trim()) return;
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoice_id: invoice._id, invoice_type: kind, text: commentText.trim() }),
    });
    if (res.ok) {
      setCommentText('');
      loadComments();
      onChanged();
    } else {
      messageApi.error('Не удалось добавить комментарий');
    }
  }

  function confirmPay() {
    modal.confirm({
      title: `Отметить счёт как оплачено?`,
      okText: 'Да', cancelText: 'Отмена',
      async onOk() {
        const res = await fetch(`/api/${kind}/${invoice._id}/pay`, { method: 'POST', headers: authHeaders() });
        if (res.ok) { messageApi.success('Оплачено'); onChanged(); }
        else messageApi.error('Ошибка');
      },
    });
  }

  function confirmDelete() {
    modal.confirm({
      title: 'Удалить счёт?',
      content: 'Действие необратимо.',
      okText: 'Удалить', cancelText: 'Отмена', okButtonProps: { danger: true },
      async onOk() {
        const res = await fetch(`/api/${kind}/${invoice._id}`, { method: 'DELETE', headers: authHeaders() });
        if (res.ok) { messageApi.success('Удалено'); onChanged(); }
        else messageApi.error('Ошибка удаления');
      },
    });
  }

  const inv = invoice as OutgoingInvoiceDTO;
  const inc = invoice as IncomingInvoiceDTO;
  const isOut = kind === 'outgoing';
  const title = isOut ? inv.recipient : (inc.description || 'Без описания');

  return (
    <div className={`invoice-card status-${invoice.status}`}>
      <div className="fieldset-header">
        <strong style={{ fontSize: 15 }}>{title}</strong>
        <Badge color={invoice.status === 'paid' ? 'green' : invoice.status === 'created' || invoice.status === 'new' ? 'gold' : 'blue'}
          text={STATUS_LABEL[invoice.status]} />
      </div>

      <div style={{ color: '#888', fontSize: 13 }}>
        {format(new Date(invoice.created_at), 'd MMM yyyy HH:mm', { locale: ru })}
        {isOut && <> · Итого: <b className="num">{inv.total.toLocaleString('ru-RU')} ₽</b></>}
        {!isOut && inc.amount != null && <> · Сумма: <b className="num">{inc.amount.toLocaleString('ru-RU')} ₽</b></>}
      </div>

      {isOut && inv.positions?.length > 0 && (
        <table className="position-table num" style={{ fontSize: 13, width: '100%' }}>
          <tbody>
            {inv.positions.map((p, i) => (
              <tr key={i}>
                <td>{p.name}</td>
                <td style={{ textAlign: 'right' }}>{p.quantity} × {Number(p.price).toLocaleString('ru-RU')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Действия */}
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <Tooltip title="Изменить">
          <Button size="small" icon={<EditOutlined />} onClick={onEdit} />
        </Tooltip>
        <Tooltip title="Удалить">
          <Button size="small" danger icon={<DeleteOutlined />} onClick={confirmDelete} />
        </Tooltip>
        {invoice.status !== 'paid' && (
          <Tooltip title="Оплачено">
            <Button size="small" type="primary" style={{ background: '#52c41a', borderColor: '#52c41a' }}
              icon={<CheckCircleOutlined />} onClick={confirmPay} />
          </Tooltip>
        )}
        {isOut && invoice.status === 'created' && (
          <Tooltip title="Выставить счёт (отправить получателю)">
            <Button size="small" style={{ background: '#1677ff', borderColor: '#1677ff', color: '#fff' }}
              onClick={async () => {
                const res = await fetch(`/api/outgoing/${invoice._id}/pay?action=invoiced`, { method: 'POST', headers: authHeaders() });
                if (res.ok) { messageApi.success('Счёт выставлен'); onChanged(); }
                else messageApi.error('Ошибка');
              }}>
              Выставлен
            </Button>
          </Tooltip>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <Tooltip title="Файлы">
            <Button 
              size="middle"
              icon={<FolderOpenOutlined />} 
              onClick={toggleFiles}
              style={{ 
                background: filesOpen ? '#722ed1' : '#f9f0ff', 
                borderColor: '#722ed1',
                color: filesOpen ? '#fff' : '#722ed1'
              }} 
            />
          </Tooltip>
          <Tooltip title="Комментарии">
            <Button 
              size="middle"
              icon={<MessageOutlined />} 
              onClick={toggleComments}
              style={{ 
                background: commentsOpen ? '#faad14' : '#fffbe6', 
                borderColor: '#faad14',
                color: commentsOpen ? '#fff' : '#d48806'
              }} 
            />
          </Tooltip>
        </div>
      </div>

      {/* Раскрывашка файлов */}
      {filesOpen && (
        <div style={{ borderTop: '1px solid #eee', paddingTop: 8 }}>
          {loadingFiles ? (
            <div style={{ textAlign: 'center', padding: 12 }}>
              <Spin size="small" /> <span style={{ marginLeft: 8, color: '#888' }}>Загрузка...</span>
            </div>
          ) : files.length === 0 ? (
            <span style={{ color: '#999', fontSize: 13 }}>Файлов нет</span>
          ) : (
            files.map((f) => (
            <div key={f._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', fontSize: 13 }}>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.original_name}
              </span>
              <Tooltip title="Посмотреть"><Button size="small" type="text" icon={<EyeOutlined />} onClick={() => handleView(f)} /></Tooltip>
              <Tooltip title="Скачать">
                <Button size="small" type="text" icon={<DownloadOutlined />}
                  onClick={async () => {
                    const url = await openFile(f, 'download');
                    if (url) {
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = f.original_name;
                      a.click();
                    }
                  }} />
              </Tooltip>
            </div>
            ))
          )}
        </div>
      )}

      {/* Раскрывашка комментариев */}
      {commentsOpen && (
        <div style={{ borderTop: '1px solid #eee', paddingTop: 8 }}>
          {comments.length === 0 && <span style={{ color: '#999', fontSize: 13 }}>Комментариев нет</span>}
          {comments.map((c) => (
            <div key={c._id} style={{ fontSize: 13, padding: '3px 0' }}>
              <b style={{ color: c.author === 'admin' ? '#ff4d4f' : '#52c41a' }}>{c.author}</b>: {c.text}
              <span style={{ color: '#aaa', marginLeft: 6 }}>
                {format(new Date(c.created_at), 'd.MM HH:mm')}
              </span>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <Input.TextArea
              rows={1} placeholder="Комментарий..." value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onPressEnter={(e) => { e.preventDefault(); addComment(); }}
              style={{ flex: 1 }}
            />
            <Button type="primary" onClick={addComment} disabled={!commentText.trim()}>
              Отправить
            </Button>
          </div>
        </div>
      )}

      {/* Превью картинки */}
      <Modal open={!!previewUrl} footer={null} onCancel={() => setPreviewUrl(null)} centered>
        {previewUrl && <img src={previewUrl} alt="превью" style={{ width: '100%' }} />}
      </Modal>
    </div>
  );
}
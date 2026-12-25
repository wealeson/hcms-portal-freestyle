import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileUp, Plus, Stamp } from 'lucide-react';
import type { Community, SealRequest, UserProfile } from '../../types';
import { SEAL_STATUS_LABELS, todayDateString } from '../../lib/governance';
import {
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

export function SealsView({
  community,
  user,
  seals,
  initialSelectedId,
  onClearInitial,
  onSaveSeal,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  seals: SealRequest[];
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onSaveSeal: (s: SealRequest) => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'archived'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [creating, setCreating] = useState(false);
  const [approverNote, setApproverNote] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<SealRequest['fileType']>('合同');
  const [newFile, setNewFile] = useState('');
  const [newCopies, setNewCopies] = useState('2');
  const [newPurpose, setNewPurpose] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const scoped = useMemo(
    () => seals.filter((s) => s.communityId === community.id),
    [seals, community.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((s) => {
      if (filter === 'pending' && s.status !== 'pending' && s.status !== 'approved' && s.status !== 'sealed') return false;
      if (filter === 'archived' && s.status !== 'archived' && s.status !== 'rejected') return false;
      if (!q) return true;
      return `${s.title} ${s.fileType} ${s.purpose}`.toLowerCase().includes(q);
    });
  }, [scoped, filter, query]);

  const selected = scoped.find((s) => s.id === selectedId) || null;

  useEffect(() => {
    setApproverNote(selected?.approverNote || '');
  }, [selected]);

  const handleCreate = () => {
    if (!newTitle.trim() || !newPurpose.trim()) {
      onToast('请填写文件名称和用章说明');
      return;
    }
    const next: SealRequest = {
      id: `seal-${Date.now()}`,
      communityId: community.id,
      title: newTitle.trim(),
      fileType: newType,
      fileName: newFile.trim() || `${newTitle.trim()}.pdf`,
      fileSize: '1.1 MB',
      copies: Math.max(1, Number(newCopies) || 1),
      purpose: newPurpose.trim(),
      applicant: user.name,
      submittedAt: todayDateString(),
      status: 'pending',
    };
    onSaveSeal(next);
    setCreating(false);
    setNewTitle('');
    setNewPurpose('');
    setNewFile('');
    setSelectedId(next.id);
    onToast('已提交单独文件用章审批');
  };

  if (selected) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => setSelectedId(null)}>
          <ArrowLeft className="w-4 h-4" />
          返回用章列表
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <SectionBlock className="lg:col-span-2" title={selected.title}>
            <dl className="divide-y divide-border text-[14px]">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">当前状态</dt>
                <dd>
                  <StatusMark
                    label={SEAL_STATUS_LABELS[selected.status]}
                    tone={selected.status === 'archived' ? 'success' : selected.status === 'rejected' ? 'danger' : 'warning'}
                  />
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">文件类型</dt>
                <dd className="text-ink font-medium">{selected.fileType}（{selected.copies} 份）</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">待盖章文件</dt>
                <dd className="text-pine font-medium">{selected.fileName}（{selected.fileSize}）</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">申请人 / 日期</dt>
                <dd className="text-ink tabular-nums">{selected.applicant} · {selected.submittedAt}</dd>
              </div>
              <div className="py-3">
                <dt className="text-ink-muted mb-1.5">用章用途说明</dt>
                <dd className="text-ink-secondary leading-relaxed">{selected.purpose}</dd>
              </div>
              {selected.stampedFileName ? (
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">已留存盖章件</dt>
                  <dd className="text-success font-medium">{selected.stampedFileName}</dd>
                </div>
              ) : null}
            </dl>
          </SectionBlock>

          <SectionBlock title="审批与用章办理">
            <div className="space-y-3">
              {selected.status === 'pending' ? (
                <>
                  <label className="block text-[13px] text-ink-muted" htmlFor="seal-note">
                    审批意见（选填）
                  </label>
                  <textarea
                    id="seal-note"
                    rows={3}
                    value={approverNote}
                    onChange={(e) => setApproverNote(e.target.value)}
                    placeholder="填写核对说明…"
                    className="w-full px-3 py-2 border border-border-strong rounded-lg text-[14px]"
                  />
                  <Button
                    fullWidth
                    onClick={() => {
                      onSaveSeal({
                        ...selected,
                        status: 'approved',
                        approverNote: approverNote.trim() || '同意用章',
                        approvedAt: todayDateString(),
                      });
                      onToast('已批准用章申请，请安排盖章');
                    }}
                  >
                    批准用章
                  </Button>
                  <Button
                    fullWidth
                    variant="danger"
                    onClick={() => {
                      onSaveSeal({
                        ...selected,
                        status: 'rejected',
                        approverNote: approverNote.trim() || '材料不完整，请补充后再报',
                      });
                      onToast('已驳回用章申请');
                    }}
                  >
                    驳回申请
                  </Button>
                </>
              ) : null}

              {selected.status === 'approved' ? (
                <div className="space-y-3">
                  <p className="text-[13px] text-ink-secondary">
                    审批意见：{selected.approverNote || '同意用章'}
                  </p>
                  <Button
                    fullWidth
                    onClick={() => {
                      onSaveSeal({
                        ...selected,
                        status: 'sealed',
                        stampedFileName: `${selected.title}_已盖章扫描件.pdf`,
                        sealedAt: todayDateString(),
                      });
                      onToast('已记录盖章，请确认留存归档');
                    }}
                  >
                    <Stamp className="w-4 h-4" />
                    确认盖章并上传盖章件
                  </Button>
                </div>
              ) : null}

              {selected.status === 'sealed' ? (
                <Button
                  fullWidth
                  onClick={() => {
                    onSaveSeal({
                      ...selected,
                      status: 'archived',
                      archivedAt: todayDateString(),
                    });
                    onToast('盖章件已留存归档');
                  }}
                >
                  确认留存归档
                </Button>
              ) : null}

              {selected.status === 'archived' ? (
                <StatusMark label={`已归档（${selected.archivedAt || selected.sealedAt || ''}）`} tone="success" />
              ) : null}

              {selected.status === 'rejected' ? (
                <p className="text-[13px] text-danger">驳回原因：{selected.approverNote}</p>
              ) : null}
            </div>
          </SectionBlock>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="用章审批"
        subtitle="仅用于合同、委托书、证明等单独文件盖章留存（正式发文会签完直接盖章，无需在此审批）"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" />
            申请用章
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: '全部', count: scoped.length },
            { value: 'pending', label: '办理中', count: scoped.filter((s) => s.status !== 'archived' && s.status !== 'rejected').length },
            { value: 'archived', label: '已归档/驳回', count: scoped.filter((s) => s.status === 'archived' || s.status === 'rejected').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索文件名称或类型…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的用章申请"
          description="需要给合同、委托书或证明文件盖章时，点击“申请用章”提交。"
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className="w-full px-5 py-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">{s.title}</p>
                  <p className="text-[13px] text-ink-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <span>{s.fileType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{s.copies} 份</span>
                    <span aria-hidden="true">·</span>
                    <span>申请人：{s.applicant}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{s.submittedAt}</span>
                  </p>
                </div>
                <StatusMark
                  label={SEAL_STATUS_LABELS[s.status]}
                  tone={s.status === 'archived' ? 'success' : s.status === 'rejected' ? 'danger' : 'warning'}
                  className="shrink-0"
                />
              </button>
            ))}
          </div>
        </SectionBlock>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="申请单独文件用章"
        subtitle="上传合同、委托书或证明文件并说明用途"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>取消</Button>
            <Button onClick={handleCreate}>提交审批</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="seal-title">
              文件标题
            </label>
            <input
              id="seal-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="例如：2027 年电梯维保合同"
              className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="seal-type">
                文件类型
              </label>
              <select
                id="seal-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as SealRequest['fileType'])}
                className="w-full px-3 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              >
                <option value="合同">合同</option>
                <option value="委托书">委托书</option>
                <option value="证明">证明</option>
                <option value="其他">其他</option>
              </select>
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="seal-copies">
                份数
              </label>
              <input
                id="seal-copies"
                type="number"
                min={1}
                value={newCopies}
                onChange={(e) => setNewCopies(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px] tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="seal-file">
              附件文件名（演示上传）
            </label>
            <div className="flex gap-2">
              <input
                id="seal-file"
                type="text"
                value={newFile}
                onChange={(e) => setNewFile(e.target.value)}
                placeholder="例如：电梯维保合同_待盖章.pdf"
                className="flex-1 px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
              <Button
                variant="secondary"
                onClick={() => setNewFile(`${newTitle.trim() || '用章文件'}_终版.pdf`)}
              >
                <FileUp className="w-4 h-4" />
                模拟选择
              </Button>
            </div>
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="seal-purpose">
              用章用途说明
            </label>
            <textarea
              id="seal-purpose"
              rows={3}
              value={newPurpose}
              onChange={(e) => setNewPurpose(e.target.value)}
              placeholder="请说明签署对象、递交单位及留存份数…"
              className="w-full px-3.5 py-2.5 border border-border-strong rounded-lg text-[14px]"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

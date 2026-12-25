import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye, FileText, CheckCircle2 } from 'lucide-react';
import type { Attachment, Community, Consultation, OfficialDoc, UserProfile } from '../../types';
import { computeConsultationStats } from '../../lib/governance';
import {
  Button,
  EmptyState,
  Modal,
  PageHeader,
  RedHeaderPreview,
  SearchInput,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

/* ── 查公示 ──────────────────────────────────────────────── */
export function NoticesView({
  community,
  docs,
  initialSelectedId,
  onClearInitial,
  onToast,
}: {
  community: Community;
  docs: OfficialDoc[];
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onToast: (msg: string) => void;
}) {
  const [category, setCategory] = useState<'all' | '通知' | '决议' | '公告' | '函件'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const published = useMemo(
    () => docs.filter((d) => d.communityId === community.id && d.status === 'published'),
    [docs, community.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (!q) return true;
      return `${d.title} ${d.docNumber} ${d.summary}`.toLowerCase().includes(q);
    });
  }, [published, category, query]);

  const selected = published.find((d) => d.id === selectedId) || null;

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Button variant="ghost" onClick={() => setSelectedId(null)}>
            <ArrowLeft className="w-4 h-4" />
            返回公示列表
          </Button>
          <span className="text-[13px] text-ink-muted tabular-nums">
            发布于 {selected.publishedAt || selected.updatedAt} · {selected.noticeScope || '全体业主'}
          </span>
        </div>

        <RedHeaderPreview doc={selected} communityName={community.name} showSeal />

        <SectionBlock title={`附件（${selected.attachments.length}）`} padded={false}>
          {selected.attachments.length === 0 ? (
            <p className="p-5 text-[14px] text-ink-muted">本公示暂无附加文件。</p>
          ) : (
            <div className="divide-y divide-border">
              {selected.attachments.map((att) => (
                <div key={att.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-pine shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-ink truncate">{att.name}</p>
                      <p className="text-[12px] text-ink-muted tabular-nums">
                        {att.size} · {att.uploadedAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" onClick={() => setPreviewAttachment(att)}>
                      <Eye className="w-4 h-4" />
                      预览
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToast(`已开始下载「${att.name}」（演示模拟）`)}
                    >
                      <Download className="w-4 h-4" />
                      下载
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionBlock>

        <Modal
          open={Boolean(previewAttachment)}
          onClose={() => setPreviewAttachment(null)}
          title={previewAttachment?.name || '附件预览'}
          subtitle={`${previewAttachment?.size || ''} · 上传于 ${previewAttachment?.uploadedAt || ''}`}
          footer={
            <Button
              onClick={() => {
                if (previewAttachment) onToast(`已下载「${previewAttachment.name}」（演示模拟）`);
                setPreviewAttachment(null);
              }}
            >
              <Download className="w-4 h-4" />
              下载文件
            </Button>
          }
        >
          <div className="p-4 bg-canvas border border-border rounded-lg text-[14px] leading-relaxed text-ink-secondary">
            {previewAttachment?.previewText || '该附件为正式归档扫描件（演示环境展示摘要预览）。'}
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="查公示"
        subtitle={`${community.name} 正式盖章发布的公告、决议与公共收益公示`}
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={category}
          onChange={setCategory}
          items={[
            { value: 'all', label: '全部', count: published.length },
            { value: '公告', label: '公告' },
            { value: '通知', label: '通知' },
            { value: '决议', label: '决议' },
            { value: '函件', label: '函件' },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索标题或发文字号…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的公示"
          description="您可以清空筛选条件，或稍后查看业委会新发布的正式文件。"
          actionLabel={query || category !== 'all' ? '清空筛选' : undefined}
          onAction={() => {
            setQuery('');
            setCategory('all');
          }}
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {filtered.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedId(doc.id)}
                className="w-full px-5 py-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas transition-colors cursor-pointer min-h-[76px]"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink leading-snug">{doc.title}</p>
                  <p className="text-[13px] text-ink-secondary mt-1 line-clamp-1">{doc.summary}</p>
                  <p className="text-[12px] text-ink-muted mt-1.5 flex flex-wrap items-center gap-x-2">
                    <span>{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{doc.docNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{doc.publishedAt || doc.updatedAt}</span>
                    {doc.attachments.length > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{doc.attachments.length} 个附件</span>
                      </>
                    ) : null}
                  </p>
                </div>
                <StatusMark label="已盖章公示" tone="success" className="shrink-0" />
              </button>
            ))}
          </div>
        </SectionBlock>
      )}
    </div>
  );
}

/* ── 参与征询 ────────────────────────────────────────────── */
export function ConsultationsView({
  community,
  user,
  consultations,
  initialSelectedId,
  onClearInitial,
  onSubmitOpinion,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  consultations: Consultation[];
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onSubmitOpinion: (consultationId: string, choiceId: string, opinion: string) => void;
  onToast: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [choiceId, setChoiceId] = useState('');
  const [opinion, setOpinion] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const scoped = useMemo(
    () => consultations.filter((c) => c.communityId === community.id),
    [consultations, community.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return `${c.title} ${c.summary} ${c.category}`.toLowerCase().includes(q);
    });
  }, [scoped, statusFilter, query]);

  const selected = scoped.find((c) => c.id === selectedId) || null;

  useEffect(() => {
    if (selected) {
      setChoiceId(selected.myChoiceId || selected.options[0]?.id || '');
      setOpinion(selected.myOpinion || '');
    }
  }, [selected]);

  if (selected) {
    const stats = computeConsultationStats(selected);
    const alreadySubmitted = Boolean(selected.myChoiceId);
    const closed = selected.status === 'closed';

    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => setSelectedId(null)}>
          <ArrowLeft className="w-4 h-4" />
          返回征询列表
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-3 space-y-5">
            <SectionBlock>
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted mb-2">
                <span>{selected.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">截止 {selected.deadline}</span>
                <span aria-hidden="true">·</span>
                <span>{selected.targetScope}</span>
              </div>
              <h1 className="text-[22px] font-semibold text-ink leading-snug">{selected.title}</h1>
              <p className="text-[15px] text-ink-secondary mt-3 leading-relaxed">{selected.summary}</p>
            </SectionBlock>

            <SectionBlock title={alreadySubmitted ? '我的意见（已提交）' : closed ? '征询已结束' : '发表我的意见'}>
              {closed && !alreadySubmitted ? (
                <p className="text-[14px] text-ink-muted">本项意见征询已截止，欢迎查看右侧统计汇总与邻居留言。</p>
              ) : (
                <div className="space-y-4">
                  <fieldset disabled={alreadySubmitted || closed} className="space-y-2.5">
                    <legend className="text-[14px] font-medium text-ink mb-2">请选择您的态度</legend>
                    {selected.options.map((opt) => {
                      const active = choiceId === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-3.5 rounded-lg border transition-colors min-h-[48px] ${
                            alreadySubmitted || closed ? 'cursor-default' : 'cursor-pointer'
                          } ${
                            active
                              ? 'border-pine bg-pine-soft/50 text-ink'
                              : 'border-border bg-surface hover:bg-canvas text-ink-secondary'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`consult-${selected.id}`}
                            checked={active}
                            onChange={() => setChoiceId(opt.id)}
                            className="w-4 h-4 accent-[#1d5b4e]"
                          />
                          <span className="text-[15px] font-medium">{opt.label}</span>
                        </label>
                      );
                    })}
                  </fieldset>

                  <div>
                    <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="con-opinion">
                      补充说明或建议（选填）
                    </label>
                    <textarea
                      id="con-opinion"
                      rows={3}
                      disabled={alreadySubmitted || closed}
                      value={opinion}
                      onChange={(e) => setOpinion(e.target.value)}
                      placeholder="说说您的真实想法，例如位置调整、施工时间提醒等…"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-border-strong text-[14px] bg-surface disabled:bg-canvas focus:border-pine outline-none"
                    />
                  </div>

                  {alreadySubmitted ? (
                    <div className="flex items-center gap-2 text-success text-[14px]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>感谢 {user.name} 参与，您的意见已计入汇总结果。</span>
                    </div>
                  ) : !closed ? (
                    <Button
                      size="lg"
                      onClick={() => {
                        if (!choiceId) {
                          onToast('请先选择一个选项');
                          return;
                        }
                        onSubmitOpinion(selected.id, choiceId, opinion.trim());
                        onToast('提交成功！结果汇总已实时更新');
                      }}
                    >
                      提交我的意见
                    </Button>
                  ) : null}
                </div>
              )}
            </SectionBlock>
          </div>

          <div className="lg:col-span-2 space-y-5">
            <SectionBlock
              title="结果汇总"
              subtitle={`已参与 ${stats.totalResponses} 户 · 参与率 ${stats.participationRate}%`}
            >
              <div className="space-y-4">
                {stats.options.map((opt) => (
                  <div key={opt.id}>
                    <div className="flex items-baseline justify-between gap-2 text-[14px] mb-1.5">
                      <span className="text-ink font-medium">{opt.label}</span>
                      <span className="font-mono tabular-nums text-ink-secondary shrink-0">
                        {opt.percent}%（{opt.count}）
                      </span>
                    </div>
                    <div className="h-2.5 bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-pine rounded-full transition-all duration-300"
                        style={{ width: `${opt.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </SectionBlock>

            <SectionBlock title={`邻居留言（${selected.responses.length}）`} padded={false}>
              {selected.responses.length === 0 ? (
                <p className="p-5 text-[14px] text-ink-muted">暂未收到文字建议。</p>
              ) : (
                <div className="divide-y divide-border">
                  {selected.responses.map((res) => (
                    <div key={res.id} className="px-5 py-3.5">
                      <p className="text-[12px] text-ink-muted flex flex-wrap items-center gap-x-2">
                        <span className="font-medium text-ink">{res.residentName}</span>
                        <span>{res.building}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-pine">{res.choiceLabel}</span>
                      </p>
                      <p className="text-[14px] text-ink-secondary mt-1.5 leading-relaxed">
                        {res.opinion || '（仅选择态度，未填写文字说明）'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </SectionBlock>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="参与征询"
        subtitle="小区重要事项提前听取邻居想法，提交后实时看到汇总结果"
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={statusFilter}
          onChange={setStatusFilter}
          items={[
            { value: 'all', label: '全部', count: scoped.length },
            { value: 'open', label: '进行中', count: scoped.filter((c) => c.status === 'open').length },
            { value: 'closed', label: '已结束', count: scoped.filter((c) => c.status === 'closed').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索征询主题…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="暂无匹配的意见征询"
          description="当前小区没有符合条件的征询事项。"
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const stats = computeConsultationStats(c);
            const done = Boolean(c.myChoiceId);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className="w-full p-5 bg-surface border border-border rounded-xl hover:border-border-strong transition-colors text-left cursor-pointer"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold text-ink leading-snug">{c.title}</h2>
                    <p className="text-[14px] text-ink-secondary mt-1.5">{c.summary}</p>
                  </div>
                  <div className="shrink-0">
                    {done ? (
                      <StatusMark label="我已参与" tone="success" />
                    ) : c.status === 'open' ? (
                      <StatusMark label="待我发表意见" tone="warning" />
                    ) : (
                      <StatusMark label="已结束" tone="neutral" />
                    )}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted">
                  <span>
                    {c.category} · 截止 <span className="tabular-nums">{c.deadline}</span>
                  </span>
                  <span className="tabular-nums">
                    已收 {stats.totalResponses} 份意见（{stats.participationRate}%）
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

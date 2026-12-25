import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  FilePlus2,
  History,
  Paperclip,
  Plus,
  Sparkles,
  Stamp,
  Upload,
} from 'lucide-react';
import type { AiMode, Community, DocStatus, OfficialDoc, UserProfile } from '../../types';
import {
  DOC_STATUS_LABELS,
  DOC_STATUS_ORDER,
  computeVoteStats,
  getDocProgressStep,
  getNextDocStatus,
  todayDateString,
} from '../../lib/governance';
import {
  AiAssistantModal,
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

export function DocsView({
  community,
  user,
  docs,
  aiMode,
  initialSelectedId,
  onClearInitial,
  onSaveDoc,
  onConsumeCredits,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  docs: OfficialDoc[];
  aiMode: AiMode;
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onSaveDoc: (doc: OfficialDoc) => void;
  onConsumeCredits: (amount: number) => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'actionable' | 'published'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<OfficialDoc['category']>('通知');
  const [newBody, setNewBody] = useState('');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const scoped = useMemo(
    () => docs.filter((d) => d.communityId === community.id),
    [docs, community.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((d) => {
      if (filter === 'published' && d.status !== 'published') return false;
      if (filter === 'actionable' && d.status === 'published') return false;
      if (!q) return true;
      return `${d.title} ${d.docNumber} ${d.category}`.toLowerCase().includes(q);
    });
  }, [scoped, filter, query]);

  const selected = scoped.find((d) => d.id === selectedId) || null;

  const handleCreateDoc = () => {
    if (!newTitle.trim()) {
      onToast('请填写发文标题');
      return;
    }
    const count = scoped.length + 24;
    const doc: OfficialDoc = {
      id: `doc-${Date.now()}`,
      communityId: community.id,
      docNumber: `${community.name.slice(0, 1)}业发〔2026〕${count}号`,
      title: newTitle.trim(),
      category: newCategory,
      summary: (newBody.trim() || '新建草稿，待完善正文内容。').slice(0, 60),
      body: newBody.trim() || '各位业主、住户：\n\n（请补充正文内容，或使用 AI 写作助手快速起草）',
      issuer: `${community.name}业主委员会`,
      author: user.name,
      status: 'draft',
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
      versions: [
        {
          version: 'V1.0',
          savedAt: `${todayDateString()} 10:00`,
          author: user.name,
          note: '新建初稿',
          title: newTitle.trim(),
          body: newBody.trim(),
        },
      ],
      attachments: [],
      votes: [],
      countersigns: [
        { memberName: '李明华', memberTitle: '主任', signed: false },
        { memberName: '陈志强', memberTitle: '副主任', signed: false },
        { memberName: '周慧兰', memberTitle: '委员', signed: false },
      ],
      noticeScope: '全体业主与住户',
    };
    onSaveDoc(doc);
    setCreating(false);
    setNewTitle('');
    setNewBody('');
    setSelectedId(doc.id);
    onToast('已创建发文草稿');
  };

  if (selected) {
    const stepIndex = getDocProgressStep(selected.status);
    const voteStats = computeVoteStats(selected.votes);
    const myVoted = selected.votes.some((v) => v.memberName === user.name);
    const allSigned = selected.countersigns.length > 0 && selected.countersigns.every((c) => c.signed);

    const saveNewVersion = (note = '手动保存修改') => {
      const nextVer = `V${selected.versions.length + 1}.0`;
      onSaveDoc({
        ...selected,
        updatedAt: todayDateString(),
        versions: [
          {
            version: nextVer,
            savedAt: `${todayDateString()} 刚刚`,
            author: user.name,
            note,
            title: selected.title,
            body: selected.body,
          },
          ...selected.versions,
        ],
      });
      onToast(`已保存版本 ${nextVer}`);
    };

    const advance = (action: Parameters<typeof getNextDocStatus>[1], extra?: Partial<OfficialDoc>, toastMsg?: string) => {
      const nextStatus = getNextDocStatus(selected.status, action);
      if (!nextStatus) return;
      onSaveDoc({
        ...selected,
        ...extra,
        status: nextStatus,
        updatedAt: todayDateString(),
      });
      if (toastMsg) onToast(toastMsg);
    };

    const handleVote = (choice: 'agree' | 'oppose' | 'abstain') => {
      const updatedVotes = [
        ...selected.votes.filter((v) => v.memberName !== user.name),
        { memberName: user.name, memberTitle: user.title, choice, votedAt: todayDateString() },
      ];
      onSaveDoc({ ...selected, votes: updatedVotes, updatedAt: todayDateString() });
      onToast('已记录您的表决意见');
    };

    const handleCountersign = (memberName: string) => {
      const updated = selected.countersigns.map((c) =>
        c.memberName === memberName ? { ...c, signed: true, signedAt: todayDateString() } : c,
      );
      onSaveDoc({ ...selected, countersigns: updated, updatedAt: todayDateString() });
      onToast(`${memberName} 已完成会签`);
    };

    const handleAddAttachment = () => {
      const nextAtt = {
        id: `att-${Date.now()}`,
        name: `${selected.category}补充说明附件_${selected.attachments.length + 1}.pdf`,
        size: '680 KB',
        type: 'pdf' as const,
        uploadedAt: todayDateString(),
        previewText: '模拟上传的补充说明附件内容，发布公示后住户可在线预览与下载。',
      };
      onSaveDoc({
        ...selected,
        attachments: [...selected.attachments, nextAtt],
        updatedAt: todayDateString(),
      });
      onToast('已添加附件');
    };

    const stepLabels: Record<DocStatus, string> = {
      draft: '起草',
      submitted: '提交',
      finalized: '定稿',
      voting: '表决',
      countersigning: '会签',
      ready_to_seal: '直接盖章',
      sealed: '已盖章',
      published: '已公示',
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setSelectedId(null)}>
            <ArrowLeft className="w-4 h-4" />
            返回发文列表
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="subtle" size="sm" onClick={() => setAiOpen(true)}>
              <Sparkles className="w-4 h-4" />
              AI 写作助手
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setVersionsOpen(true)}>
              <History className="w-4 h-4" />
              版本（{selected.versions.length}）
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setPreviewOpen(true)}>
              <Eye className="w-4 h-4" />
              排版预览
            </Button>
          </div>
        </div>

        {/* Workflow Progress Bar */}
        <SectionBlock>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <p className="text-[12px] font-mono tabular-nums text-ink-muted">{selected.docNumber}</p>
              <h1 className="text-[20px] font-semibold text-ink mt-0.5">{selected.title}</h1>
            </div>
            <StatusMark
              label={DOC_STATUS_LABELS[selected.status]}
              tone={selected.status === 'published' ? 'success' : selected.status === 'ready_to_seal' ? 'warning' : 'pine'}
            />
          </div>
          <ol className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-[12px]">
            {DOC_STATUS_ORDER.map((st, idx) => {
              const done = idx < stepIndex;
              const active = idx === stepIndex;
              return (
                <li key={st} className="flex flex-col gap-1.5">
                  <span
                    className={`h-1.5 rounded-full ${
                      done ? 'bg-success' : active ? 'bg-pine' : 'bg-surface-subtle'
                    }`}
                  />
                  <span className={active ? 'text-pine font-semibold' : done ? 'text-success' : 'text-ink-muted'}>
                    {stepLabels[st]}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="text-[12px] text-ink-muted mt-3">
            说明：正式发文完成委员会签后<strong>直接盖章</strong>，无需再走「用章审批」模块。
          </p>
        </SectionBlock>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Document Editor */}
          <div className="lg:col-span-2 space-y-5">
            <SectionBlock title="发文内容">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-ink-muted mb-1" htmlFor="doc-edit-title">
                    标题
                  </label>
                  <input
                    id="doc-edit-title"
                    type="text"
                    disabled={selected.status === 'published'}
                    value={selected.title}
                    onChange={(e) => onSaveDoc({ ...selected, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[15px] bg-surface disabled:bg-canvas focus:border-pine outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-ink-muted mb-1" htmlFor="doc-edit-body">
                    正文
                  </label>
                  <textarea
                    id="doc-edit-body"
                    rows={11}
                    disabled={selected.status === 'published'}
                    value={selected.body}
                    onChange={(e) => onSaveDoc({ ...selected, body: e.target.value })}
                    className="w-full px-3.5 py-3 border border-border-strong rounded-lg text-[15px] leading-relaxed bg-surface disabled:bg-canvas focus:border-pine outline-none resize-y"
                  />
                </div>
                {selected.status !== 'published' ? (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => saveNewVersion('保存修订版本')}>
                      保存为新版本
                    </Button>
                    <Button variant="subtle" size="sm" onClick={() => setAiOpen(true)}>
                      <Sparkles className="w-4 h-4" />
                      用 AI 润色/改写
                    </Button>
                  </div>
                ) : null}
              </div>
            </SectionBlock>

            <SectionBlock
              title={`附件（${selected.attachments.length}）`}
              action={
                selected.status !== 'published' ? (
                  <Button variant="secondary" size="sm" onClick={handleAddAttachment}>
                    <Paperclip className="w-4 h-4" />
                    添加附件
                  </Button>
                ) : null
              }
              padded={false}
            >
              {selected.attachments.length === 0 ? (
                <p className="p-5 text-[14px] text-ink-muted">暂未上传附件。</p>
              ) : (
                <div className="divide-y divide-border">
                  {selected.attachments.map((att) => (
                    <div key={att.id} className="px-5 py-3 flex items-center justify-between text-[14px]">
                      <span className="text-ink truncate">{att.name}</span>
                      <span className="text-[12px] text-ink-muted tabular-nums shrink-0">{att.size}</span>
                    </div>
                  ))}
                </div>
              )}
            </SectionBlock>
          </div>

          {/* Workflow Action Panel */}
          <div className="space-y-5">
            <SectionBlock title="当前办理动作">
              <div className="space-y-3">
                {selected.status === 'draft' ? (
                  <Button fullWidth onClick={() => advance('submit', {}, '已提交定稿审核')}>
                    提交定稿审核
                  </Button>
                ) : null}

                {selected.status === 'submitted' ? (
                  <Button fullWidth onClick={() => advance('finalize', {}, '已完成定稿，可发起委员表决')}>
                    确认定稿
                  </Button>
                ) : null}

                {selected.status === 'finalized' ? (
                  <Button fullWidth onClick={() => advance('start_vote', {}, '已发起委员表决')}>
                    发起委员表决
                  </Button>
                ) : null}

                {selected.status === 'voting' ? (
                  <div className="space-y-3">
                    <p className="text-[13px] text-ink-secondary tabular-nums">
                      当前表决：赞成 {voteStats.agree} · 反对 {voteStats.oppose} · 弃权 {voteStats.abstain}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <Button size="sm" variant={myVoted ? 'secondary' : 'primary'} onClick={() => handleVote('agree')}>
                        赞成
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => handleVote('oppose')}>
                        反对
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => handleVote('abstain')}>
                        弃权
                      </Button>
                    </div>
                    <Button
                      fullWidth
                      variant="subtle"
                      disabled={selected.votes.length === 0}
                      onClick={() => advance('start_countersign', {}, '表决通过，已进入委员会签环节')}
                    >
                      结束表决并进入会签
                    </Button>
                  </div>
                ) : null}

                {selected.status === 'countersigning' ? (
                  <div className="space-y-2.5">
                    {selected.countersigns.map((c) => (
                      <div key={c.memberName} className="flex items-center justify-between text-[14px] py-1.5 border-b border-border last:border-b-0">
                        <span>{c.memberName}（{c.memberTitle}）</span>
                        {c.signed ? (
                          <StatusMark label="已会签" tone="success" />
                        ) : (
                          <Button size="sm" variant="secondary" onClick={() => handleCountersign(c.memberName)}>
                            签名会签
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      fullWidth
                      disabled={!allSigned}
                      onClick={() => advance('finish_countersign', {}, '会签完毕，请直接盖章（不走用章审批）')}
                    >
                      完成会签，进入直接盖章
                    </Button>
                  </div>
                ) : null}

                {selected.status === 'ready_to_seal' ? (
                  <div className="space-y-3">
                    <p className="text-[13px] text-ink-secondary leading-relaxed">
                      会签已全部完成。您可以上传已盖章扫描件，或一键加盖电子公章并直接留存（无需经过用章审批）。
                    </p>
                    <Button
                      fullWidth
                      onClick={() =>
                        advance(
                          'seal',
                          {
                            stampedFileName: `${selected.docNumber}_盖章正式件.pdf`,
                            stampedAt: todayDateString(),
                          },
                          '已完成盖章！接下来可直接发布为住户公示',
                        )
                      }
                    >
                      <Stamp className="w-4 h-4" />
                      直接盖章并上传盖章件
                    </Button>
                    <Button
                      fullWidth
                      variant="secondary"
                      onClick={() =>
                        advance(
                          'seal',
                          {
                            stampedFileName: `${selected.docNumber}_本地扫描盖章件.pdf`,
                            stampedAt: todayDateString(),
                          },
                          '已模拟上传本地盖章件',
                        )
                      }
                    >
                      <Upload className="w-4 h-4" />
                      上传纸质盖章扫描件
                    </Button>
                  </div>
                ) : null}

                {selected.status === 'sealed' ? (
                  <div className="space-y-3">
                    <p className="text-[13px] text-success">
                      已生成盖章件：{selected.stampedFileName}
                    </p>
                    <Button
                      fullWidth
                      onClick={() =>
                        advance(
                          'publish',
                          { publishedAt: todayDateString() },
                          '已发布为公示！切换回住户端「查公示」即可看到',
                        )
                      }
                    >
                      发布为小区公示
                    </Button>
                  </div>
                ) : null}

                {selected.status === 'published' ? (
                  <div className="space-y-2 text-[14px]">
                    <StatusMark label="已在住户端「查公示」展示" tone="success" />
                    <p className="text-[13px] text-ink-muted tabular-nums">
                      盖章件：{selected.stampedFileName || '已归档'}
                    </p>
                  </div>
                ) : null}
              </div>
            </SectionBlock>
          </div>
        </div>

        <Modal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          wide
          title="正式公文排版预览"
          subtitle="采用标准红头排版，盖章后自动附带业委会印章"
        >
          <RedHeaderPreview doc={selected} communityName={community.name} />
        </Modal>

        <Modal
          open={versionsOpen}
          onClose={() => setVersionsOpen(false)}
          title="历史版本记录"
          subtitle="可查看每次保存修改的稿件并恢复"
        >
          {selected.versions.length === 0 ? (
            <p className="text-[14px] text-ink-muted">暂无历史版本。</p>
          ) : (
            <div className="divide-y divide-border">
              {selected.versions.map((v) => (
                <div key={v.version} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[13px] font-semibold text-pine">{v.version}</span>
                    <span className="text-[12px] text-ink-muted tabular-nums">{v.savedAt} · {v.author}</span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">{v.note}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onSaveDoc({ ...selected, title: v.title, body: v.body, updatedAt: todayDateString() });
                      setVersionsOpen(false);
                      onToast(`已恢复到 ${v.version}`);
                    }}
                  >
                    恢复此版本
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Modal>

        <AiAssistantModal
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          contextType="doc"
          currentText={selected.body}
          aiMode={aiMode}
          credits={community.aiCredits}
          onConsumeCredits={onConsumeCredits}
          onApplyText={(newText) => {
            onSaveDoc({ ...selected, body: newText, updatedAt: todayDateString() });
            onToast('已采用 AI 文稿到正文（可随时在版本记录或 AI 助手撤销）');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="发文管理"
        subtitle="正式文件起草、表决、会签后直接盖章并发布为公示（不走用章审批）"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" />
            起草发文
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: '全部发文', count: scoped.length },
            { value: 'actionable', label: '流转中', count: scoped.filter((d) => d.status !== 'published').length },
            { value: 'published', label: '已公示', count: scoped.filter((d) => d.status === 'published').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索发文字号或标题…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的发文记录"
          description="点击“起草发文”开始起草正式通知、决议或公告。"
          actionLabel="起草第一份发文"
          onAction={() => setCreating(true)}
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {filtered.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedId(doc.id)}
                className="w-full px-5 py-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">{doc.title}</p>
                  <p className="text-[12px] text-ink-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <span className="font-mono tabular-nums">{doc.docNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>拟稿：{doc.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">更新 {doc.updatedAt}</span>
                  </p>
                </div>
                <StatusMark
                  label={DOC_STATUS_LABELS[doc.status]}
                  tone={
                    doc.status === 'published'
                      ? 'success'
                      : doc.status === 'ready_to_seal'
                        ? 'warning'
                        : 'pine'
                  }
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
        title="起草新发文"
        subtitle="创建草稿后可继续使用 AI 写作助手、添加附件与保存版本"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>取消</Button>
            <Button onClick={handleCreateDoc}>
              <FilePlus2 className="w-4 h-4" />
              创建并编辑
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-doc-title">
                发文标题
              </label>
              <input
                id="new-doc-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="例如：关于春季消防演练的通知"
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-doc-cat">
                文种
              </label>
              <select
                id="new-doc-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as OfficialDoc['category'])}
                className="w-full px-3 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              >
                <option value="通知">通知</option>
                <option value="决议">决议</option>
                <option value="公告">公告</option>
                <option value="函件">函件</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-doc-body">
              初稿内容（可留空后用 AI 起草）
            </label>
            <textarea
              id="new-doc-body"
              rows={5}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="输入正文要点或大致说明…"
              className="w-full px-3.5 py-2.5 border border-border-strong rounded-lg text-[14px]"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

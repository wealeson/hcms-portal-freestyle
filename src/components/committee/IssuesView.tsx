import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  FileSignature,
  MessageSquarePlus,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { AiMode, Community, Consultation, Issue, UserProfile } from '../../types';
import {
  AI_COSTS,
  ISSUE_STATUS_LABELS,
  computeVoteStats,
  todayDateString,
} from '../../lib/governance';
import {
  AiAssistantModal,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

export function IssuesView({
  community,
  user,
  issues,
  consultations,
  aiMode,
  initialSelectedId,
  onClearInitial,
  onSaveIssue,
  onConvertToDoc,
  onCreateConsultation,
  onConsumeCredits,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  issues: Issue[];
  consultations: Consultation[];
  aiMode: AiMode;
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onSaveIssue: (issue: Issue) => void;
  onConvertToDoc: (issue: Issue) => void;
  onCreateConsultation: (issue: Issue) => void;
  onConsumeCredits: (amount: number) => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [creating, setCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<Issue['category']>('设施修缮');
  const [draftProposal, setDraftProposal] = useState('');
  const [commentText, setCommentText] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTarget, setAiTarget] = useState<'create' | 'edit'>('create');
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiSummaryError, setAiSummaryError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const scoped = useMemo(
    () => issues.filter((i) => i.communityId === community.id),
    [issues, community.id],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((i) => {
      if (filter === 'active' && (i.status === 'drafted' || i.status === 'rejected')) return false;
      if (filter === 'done' && i.status !== 'drafted' && i.status !== 'rejected') return false;
      if (!q) return true;
      return `${i.title} ${i.category} ${i.summary}`.toLowerCase().includes(q);
    });
  }, [scoped, filter, query]);

  const selected = scoped.find((i) => i.id === selectedId) || null;

  const handleCreate = () => {
    if (!draftTitle.trim() || !draftProposal.trim()) {
      onToast('请填写议题标题和建议方案');
      return;
    }
    const next: Issue = {
      id: `issue-${Date.now()}`,
      communityId: community.id,
      title: draftTitle.trim(),
      category: draftCategory,
      summary: draftProposal.trim().slice(0, 60),
      background: '委员根据日常巡查与居民反馈提出。',
      proposal: draftProposal.trim(),
      proposer: user.name,
      status: 'discussing',
      createdAt: todayDateString(),
      comments: [],
      votes: [],
    };
    onSaveIssue(next);
    setCreating(false);
    setDraftTitle('');
    setDraftProposal('');
    setSelectedId(next.id);
    onToast('议题已提出并进入讨论阶段');
  };

  const handleAiSummarize = async (issue: Issue) => {
    setAiSummaryError(null);
    if (aiMode === 'unavailable') {
      setAiSummaryError('AI 汇总服务当前不可用（演示维护场景），请先直接阅读下方业主留言。');
      return;
    }
    const effectiveCredits = aiMode === 'insufficient_credits' ? 0 : community.aiCredits;
    if (effectiveCredits < AI_COSTS.summarizeOpinions) {
      setAiSummaryError(`当前小区 AI 点数不足（需要 ${AI_COSTS.summarizeOpinions} 点，剩余 ${effectiveCredits} 点），请联系管理员充值。`);
      return;
    }

    const linkedConsultation = consultations.find((c) => c.id === issue.consultationId);
    const opinions = linkedConsultation?.responses || [];

    setAiSummaryLoading(true);
    try {
      const resp = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueTitle: issue.title,
          opinions,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiSummaryError(data.reason || data.error || 'AI 汇总暂时不可用，未扣除点数。');
        return;
      }

      onConsumeCredits(AI_COSTS.summarizeOpinions);
      const s = data.summary || {};
      onSaveIssue({
        ...issue,
        aiSummary: {
          generatedAt: todayDateString(),
          totalOpinions: opinions.length || 1,
          supportRate: typeof s.supportRate === 'number' ? s.supportRate : 80,
          keySupports: Array.isArray(s.keySupports) ? s.keySupports : [],
          keyConcerns: Array.isArray(s.keyConcerns) ? s.keyConcerns : [],
          suggestions: Array.isArray(s.suggestions) ? s.suggestions : [],
          conclusion: s.conclusion || '建议结合业主意见完善方案后表决。',
        },
      });
      onToast(`已完成 AI 汇总（消耗 ${AI_COSTS.summarizeOpinions} 点）`);
    } catch {
      setAiSummaryError('网络异常，未能连接 AI 汇总服务，未扣除点数。');
    } finally {
      setAiSummaryLoading(false);
    }
  };

  if (selected) {
    const linkedConsultation = consultations.find((c) => c.id === selected.consultationId);
    const voteStats = computeVoteStats(selected.votes);

    const handleAddComment = () => {
      if (!commentText.trim()) return;
      onSaveIssue({
        ...selected,
        comments: [
          ...selected.comments,
          {
            id: `c-${Date.now()}`,
            author: user.name,
            roleLabel: user.title,
            content: commentText.trim(),
            createdAt: `${todayDateString()} 刚刚`,
          },
        ],
      });
      setCommentText('');
      onToast('已发布讨论意见');
    };

    const handleVote = (choice: 'agree' | 'oppose' | 'abstain') => {
      const updatedVotes = [
        ...selected.votes.filter((v) => v.memberName !== user.name),
        { memberName: user.name, memberTitle: user.title, choice, votedAt: todayDateString() },
      ];
      onSaveIssue({ ...selected, votes: updatedVotes });
      onToast('已记录您的表决');
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setSelectedId(null)}>
            <ArrowLeft className="w-4 h-4" />
            返回议题列表
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setAiTarget('edit');
                setAiOpen(true);
              }}
            >
              <Sparkles className="w-4 h-4" />
              AI 修改方案
            </Button>
            {selected.status === 'approved' && !selected.linkedDocId ? (
              <Button size="sm" onClick={() => onConvertToDoc(selected)}>
                <FileSignature className="w-4 h-4" />
                转起草发文
              </Button>
            ) : null}
          </div>
        </div>

        <SectionBlock>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-[13px] text-ink-muted">
                {selected.category} · 提出人：{selected.proposer} · <span className="tabular-nums">{selected.createdAt}</span>
              </p>
              <h1 className="text-[22px] font-semibold text-ink mt-1">{selected.title}</h1>
            </div>
            <StatusMark
              label={ISSUE_STATUS_LABELS[selected.status]}
              tone={
                selected.status === 'approved' || selected.status === 'drafted'
                  ? 'success'
                  : selected.status === 'rejected'
                    ? 'danger'
                    : 'pine'
              }
            />
          </div>

          <div className="space-y-4 text-[15px] leading-relaxed text-ink-secondary">
            <div>
              <h2 className="text-[14px] font-semibold text-ink mb-1">背景说明</h2>
              <p>{selected.background}</p>
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-ink mb-1">建议方案</h2>
              <p className="whitespace-pre-line">{selected.proposal}</p>
            </div>
          </div>
        </SectionBlock>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-5">
            {/* AI Summary of Resident Opinions */}
            <SectionBlock
              title="业主意见征询与 AI 汇总"
              subtitle={
                linkedConsultation
                  ? `已关联征询，收到 ${linkedConsultation.responses.length} 条文字留言`
                  : '可一键发起业主意见征询，听取大家想法'
              }
              action={
                linkedConsultation ? (
                  <Button
                    variant="subtle"
                    size="sm"
                    disabled={aiSummaryLoading}
                    onClick={() => handleAiSummarize(selected)}
                  >
                    <Sparkles className="w-4 h-4" />
                    {aiSummaryLoading ? '汇总中…' : `AI 汇总意见（${AI_COSTS.summarizeOpinions} 点）`}
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => onCreateConsultation(selected)}>
                    <MessageSquarePlus className="w-4 h-4" />
                    发起业主征询
                  </Button>
                )
              }
            >
              {aiSummaryError ? (
                <div className="mb-4 p-3 rounded-lg bg-warning-soft border border-[#e7d0a3] text-warning text-[13px] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiSummaryError}</span>
                </div>
              ) : null}

              {selected.aiSummary ? (
                <div className="space-y-3 text-[14px]">
                  <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink-muted pb-3 border-b border-border tabular-nums">
                    <span className="text-pine font-semibold">支持率约 {selected.aiSummary.supportRate}%</span>
                    <span>样本留言 {selected.aiSummary.totalOpinions} 条</span>
                    <span>生成于 {selected.aiSummary.generatedAt}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="font-semibold text-ink mb-1">主要支持点</p>
                      <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                        {selected.aiSummary.keySupports.map((k) => <li key={k}>{k}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-ink mb-1">主要顾虑</p>
                      <ul className="list-disc pl-4 space-y-1 text-ink-secondary">
                        {selected.aiSummary.keyConcerns.map((k) => <li key={k}>{k}</li>)}
                      </ul>
                    </div>
                  </div>
                  <p className="pt-2 border-t border-border text-ink">
                    <strong>总结建议：</strong>{selected.aiSummary.conclusion}
                  </p>
                </div>
              ) : (
                <p className="text-[14px] text-ink-muted">
                  {linkedConsultation
                    ? '点击右上角“AI 汇总意见”自动提炼业主支持点、顾虑与建议（需要 4 点）。'
                    : '尚未发起业主意见征询，点击右上角可立即生成住户端征询。'}
                </p>
              )}
            </SectionBlock>

            {/* Committee Discussion */}
            <SectionBlock title={`委员讨论（${selected.comments.length}）`}>
              <div className="space-y-4">
                {selected.comments.length === 0 ? (
                  <p className="text-[14px] text-ink-muted">暂无讨论，欢迎发表第一条看法。</p>
                ) : (
                  <div className="divide-y divide-border">
                    {selected.comments.map((c) => (
                      <div key={c.id} className="py-3 first:pt-0">
                        <p className="text-[13px] text-ink-muted">
                          <span className="font-medium text-ink">{c.author}</span> · {c.roleLabel} ·{' '}
                          <span className="tabular-nums">{c.createdAt}</span>
                        </p>
                        <p className="text-[14px] text-ink-secondary mt-1">{c.content}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-border">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="输入您的讨论意见…"
                    className="flex-1 px-3.5 py-2 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
                  />
                  <Button variant="secondary" onClick={handleAddComment}>
                    发表意见
                  </Button>
                </div>
              </div>
            </SectionBlock>
          </div>

          {/* Right Status & Voting */}
          <SectionBlock title="议题表决与流转">
            <div className="space-y-4">
              <div className="text-[14px] text-ink-secondary tabular-nums">
                当前票数：赞成 <strong>{voteStats.agree}</strong> · 反对 <strong>{voteStats.oppose}</strong> · 弃权 <strong>{voteStats.abstain}</strong>
              </div>

              {selected.status !== 'approved' && selected.status !== 'drafted' && selected.status !== 'rejected' ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" onClick={() => handleVote('agree')}>赞成</Button>
                    <Button size="sm" variant="secondary" onClick={() => handleVote('oppose')}>反对</Button>
                    <Button size="sm" variant="secondary" onClick={() => handleVote('abstain')}>弃权</Button>
                  </div>
                  <div className="pt-3 border-t border-border space-y-2">
                    {selected.status === 'proposed' || selected.status === 'discussing' ? (
                      <Button
                        fullWidth
                        variant="secondary"
                        onClick={() => {
                          onSaveIssue({ ...selected, status: 'voting' });
                          onToast('议题已进入委员表决阶段');
                        }}
                      >
                        提交进入表决
                      </Button>
                    ) : null}
                    <Button
                      fullWidth
                      onClick={() => {
                        onSaveIssue({ ...selected, status: 'approved' });
                        onToast('表决已通过，现在可以一键转起草发文');
                      }}
                    >
                      确认通过议题
                    </Button>
                    <Button
                      fullWidth
                      variant="danger"
                      onClick={() => {
                        onSaveIssue({ ...selected, status: 'rejected' });
                        onToast('议题已标记为未通过');
                      }}
                    >
                      驳回议题
                    </Button>
                  </div>
                </>
              ) : null}

              {selected.status === 'approved' ? (
                <Button fullWidth onClick={() => onConvertToDoc(selected)}>
                  <FileSignature className="w-4 h-4" />
                  一键转起草发文
                </Button>
              ) : null}

              {selected.status === 'drafted' ? (
                <p className="text-[13px] text-success">该议题已转为正式发文草稿，可在「发文」模块继续办理。</p>
              ) : null}
            </div>
          </SectionBlock>
        </div>

        <AiAssistantModal
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          contextType="issue"
          currentText={selected.proposal}
          aiMode={aiMode}
          credits={community.aiCredits}
          onConsumeCredits={onConsumeCredits}
          onApplyText={(txt) => {
            onSaveIssue({ ...selected, proposal: txt, summary: txt.slice(0, 60) });
            onToast('已将 AI 文稿应用到议题方案');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="议题管理"
        subtitle="提出议题、讨论、业主征询、AI 汇总意见、表决并一键转起草发文"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" />
            提出新议题
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: '全部议题', count: scoped.length },
            { value: 'active', label: '办理中', count: scoped.filter((i) => i.status !== 'drafted' && i.status !== 'rejected').length },
            { value: 'done', label: '已办结', count: scoped.filter((i) => i.status === 'drafted' || i.status === 'rejected').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索议题标题或分类…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的议题"
          description="点击“提出新议题”发起讨论或使用 AI 助手辅助起草。"
          actionLabel="提出新议题"
          onAction={() => setCreating(true)}
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className="w-full px-5 py-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">{item.title}</p>
                  <p className="text-[13px] text-ink-secondary mt-1 line-clamp-1">{item.summary}</p>
                  <p className="text-[12px] text-ink-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>提出人：{item.proposer}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.comments.length} 条讨论</span>
                  </p>
                </div>
                <StatusMark
                  label={ISSUE_STATUS_LABELS[item.status]}
                  tone={
                    item.status === 'approved' || item.status === 'drafted'
                      ? 'success'
                      : item.status === 'rejected'
                        ? 'danger'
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
        title="提出新议题"
        subtitle="支持使用 AI 写作助手快速把想法整理成规范议题"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>取消</Button>
            <Button onClick={handleCreate}>提交议题</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-issue-title">
                议题标题
              </label>
              <input
                id="new-issue-title"
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="例如：北门增加无障碍坡道"
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-issue-cat">
                类别
              </label>
              <select
                id="new-issue-cat"
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value as Issue['category'])}
                className="w-full px-3 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              >
                <option value="设施修缮">设施修缮</option>
                <option value="环境绿化">环境绿化</option>
                <option value="物业管理">物业管理</option>
                <option value="公共收益">公共收益</option>
                <option value="规约修订">规约修订</option>
              </select>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[14px] font-medium text-ink" htmlFor="new-issue-prop">
                建议方案
              </label>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  setAiTarget('create');
                  setAiOpen(true);
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI 写作助手
              </Button>
            </div>
            <textarea
              id="new-issue-prop"
              rows={5}
              value={draftProposal}
              onChange={(e) => setDraftProposal(e.target.value)}
              placeholder="写清楚打算怎么做、大致预算和涉及范围…"
              className="w-full px-3.5 py-2.5 border border-border-strong rounded-lg text-[14px]"
            />
          </div>
        </div>
      </Modal>

      <AiAssistantModal
        open={aiOpen && aiTarget === 'create'}
        onClose={() => setAiOpen(false)}
        contextType="issue"
        currentText={draftProposal}
        aiMode={aiMode}
        credits={community.aiCredits}
        onConsumeCredits={onConsumeCredits}
        onApplyText={(txt) => {
          setDraftProposal(txt);
          onToast('已填入 AI 生成的议题方案');
        }}
      />
    </div>
  );
}

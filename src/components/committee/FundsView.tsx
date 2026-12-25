import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Community, FundRecord, FundType, UserProfile } from '../../types';
import { computeFundSummary, formatCurrency, todayDateString } from '../../lib/governance';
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

export function FundsView({
  community,
  user,
  funds,
  onSaveFund,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  funds: FundRecord[];
  onSaveFund: (f: FundRecord) => void;
  onToast: (msg: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<FundType>('income');
  const [newCategory, setNewCategory] = useState('广告收益');
  const [newAmount, setNewAmount] = useState('');
  const [newCounterparty, setNewCounterparty] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const scoped = useMemo(
    () => funds.filter((f) => f.communityId === community.id),
    [funds, community.id],
  );
  const summary = useMemo(() => computeFundSummary(scoped), [scoped]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((f) => {
      if (typeFilter !== 'all' && f.type !== typeFilter) return false;
      if (!q) return true;
      return `${f.title} ${f.category} ${f.counterparty} ${f.summary}`.toLowerCase().includes(q);
    });
  }, [scoped, typeFilter, query]);

  const handleCreate = () => {
    const amt = Number(newAmount);
    if (!newTitle.trim() || !Number.isFinite(amt) || amt <= 0) {
      onToast('请填写正确的账目摘要与大于 0 的金额');
      return;
    }
    const next: FundRecord = {
      id: `fund-${Date.now()}`,
      communityId: community.id,
      title: newTitle.trim(),
      type: newType,
      category: newCategory,
      amount: amt,
      date: todayDateString(),
      counterparty: newCounterparty.trim() || '物业代收/专户',
      summary: newSummary.trim() || '待审批核验原始票据',
      status: 'pending_approval',
      proofFile: `票据凭证_${todayDateString().replace(/-/g, '')}.pdf`,
      createdBy: user.name,
    };
    onSaveFund(next);
    setCreating(false);
    setNewTitle('');
    setNewAmount('');
    setNewCounterparty('');
    setNewSummary('');
    onToast('已登记并提交委员审批');
  };

  const statusMeta = (st: FundRecord['status']) => {
    if (st === 'published') return { label: '已公示', tone: 'success' as const };
    if (st === 'approved') return { label: '已审批待公示', tone: 'pine' as const };
    if (st === 'pending_approval') return { label: '待审批', tone: 'warning' as const };
    return { label: '草稿', tone: 'neutral' as const };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="公共收益管理"
        subtitle={`${community.name} 公共收益账目登记、委员审批与透明公示`}
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" />
            登记收支
          </Button>
        }
      />

      {/* Tabular Summary Strip */}
      <div className="bg-surface border border-border rounded-xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-r border-border lg:border-b-0">
          <p className="text-[13px] text-ink-muted">账目总收入</p>
          <p className="font-mono text-[19px] sm:text-[22px] font-semibold text-success tabular-nums mt-1">
            {formatCurrency(summary.totalIncome)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-b border-border lg:border-b-0 lg:border-r">
          <p className="text-[13px] text-ink-muted">账目总支出</p>
          <p className="font-mono text-[19px] sm:text-[22px] font-semibold text-ink tabular-nums mt-1">
            {formatCurrency(summary.totalExpense)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-r border-border">
          <p className="text-[13px] text-ink-muted">当前结余</p>
          <p className="font-mono text-[19px] sm:text-[22px] font-semibold text-pine tabular-nums mt-1">
            {formatCurrency(summary.netBalance)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[13px] text-ink-muted">待审批 / 待公示</p>
          <p className="font-mono text-[19px] sm:text-[22px] font-semibold text-warning tabular-nums mt-1">
            {summary.pendingApprovalCount} / {summary.approvedWaitingPublishCount}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={typeFilter}
          onChange={setTypeFilter}
          items={[
            { value: 'all', label: '全部明细', count: scoped.length },
            { value: 'income', label: '收入', count: scoped.filter((f) => f.type === 'income').length },
            { value: 'expense', label: '支出', count: scoped.filter((f) => f.type === 'expense').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索项目、分类或往来单位…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的收支记录"
          description="点击“登记收支”新增公共收益或维修支出记录。"
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-border text-[13px] text-ink-muted bg-canvas/60">
                  <th className="py-3 px-5 font-medium">项目 / 往来单位</th>
                  <th className="py-3 px-3 font-medium">分类</th>
                  <th className="py-3 px-3 font-medium">日期</th>
                  <th className="py-3 px-3 font-medium text-right">金额</th>
                  <th className="py-3 px-3 font-medium">状态</th>
                  <th className="py-3 px-5 font-medium text-right">办理</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[14px]">
                {filtered.map((f) => {
                  const meta = statusMeta(f.status);
                  return (
                    <tr key={f.id} className="hover:bg-canvas/50 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-ink">{f.title}</p>
                        <p className="text-[12px] text-ink-muted mt-0.5">{f.counterparty} · {f.summary}</p>
                      </td>
                      <td className="py-3.5 px-3 text-ink-secondary whitespace-nowrap">{f.category}</td>
                      <td className="py-3.5 px-3 text-ink-muted font-mono text-[13px] tabular-nums whitespace-nowrap">
                        {f.date}
                      </td>
                      <td
                        className={`py-3.5 px-3 font-mono font-semibold tabular-nums text-right whitespace-nowrap ${
                          f.type === 'income' ? 'text-success' : 'text-ink'
                        }`}
                      >
                        {f.type === 'income' ? '+' : '-'}{formatCurrency(f.amount)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusMark label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {f.status === 'pending_approval' ? (
                          <Button
                            size="sm"
                            variant="subtle"
                            onClick={() => {
                              onSaveFund({ ...f, status: 'approved', approverNote: '核对凭证无误' });
                              onToast('已审批通过，可继续发布公示');
                            }}
                          >
                            审批通过
                          </Button>
                        ) : f.status === 'approved' ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              onSaveFund({ ...f, status: 'published', publishedAt: todayDateString() });
                              onToast('已发布公示！住户可在公共收益公示中查阅');
                            }}
                          >
                            发布公示
                          </Button>
                        ) : (
                          <span className="text-[12px] text-ink-muted tabular-nums">
                            {f.publishedAt || '已公开'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionBlock>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="登记公共收益收支"
        subtitle="提交后进入委员审批，审批通过即可向全体住户公示"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>取消</Button>
            <Button onClick={handleCreate}>提交审批</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-title">
              项目名称
            </label>
            <input
              id="fund-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="例如：12 月地面临停分成收入"
              className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-type">
                收支类型
              </label>
              <select
                id="fund-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as FundType)}
                className="w-full px-3 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              >
                <option value="income">收入</option>
                <option value="expense">支出</option>
              </select>
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-amount">
                金额（元）
              </label>
              <input
                id="fund-amount"
                type="number"
                step="0.01"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px] tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-cat">
                分类
              </label>
              <input
                id="fund-cat"
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-cp">
                往来单位
              </label>
              <input
                id="fund-cp"
                type="text"
                value={newCounterparty}
                onChange={(e) => setNewCounterparty(e.target.value)}
                placeholder="收款或付款方"
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="fund-summary">
              明细说明
            </label>
            <textarea
              id="fund-summary"
              rows={3}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="简述周期、单价或验收情况…"
              className="w-full px-3.5 py-2.5 border border-border-strong rounded-lg text-[14px]"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

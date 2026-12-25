import type {
  AppState,
  Community,
  Consultation,
  DocStatus,
  FundRecord,
  HouseBinding,
  Issue,
  IssueStatus,
  Meeting,
  NavSection,
  OfficialDoc,
  SealRequest,
  SealStatus,
} from '../types';

export const AI_COSTS = {
  followUp: 1,
  draft: 5,
  polish: 3,
  rewrite: 2,
  summarizeOpinions: 4,
} as const;

export const DOC_STATUS_LABELS: Record<DocStatus, string> = {
  draft: '草稿中',
  submitted: '待定稿审核',
  finalized: '已定稿待表决',
  voting: '委员表决中',
  countersigning: '会签中',
  ready_to_seal: '待直接盖章',
  sealed: '已盖章待发布',
  published: '已发布公示',
};

export const DOC_STATUS_ORDER: DocStatus[] = [
  'draft',
  'submitted',
  'finalized',
  'voting',
  'countersigning',
  'ready_to_seal',
  'sealed',
  'published',
];

export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  proposed: '新提出',
  discussing: '委员讨论中',
  consulting: '业主征询中',
  voting: '委员表决中',
  approved: '已通过待发文',
  rejected: '未通过',
  drafted: '已转起草发文',
};

export const SEAL_STATUS_LABELS: Record<SealStatus, string> = {
  pending: '待审批',
  approved: '已批准待盖章',
  rejected: '已驳回',
  sealed: '已盖章待留存',
  archived: '已留存归档',
};

export type DocAction =
  | 'submit'
  | 'finalize'
  | 'start_vote'
  | 'start_countersign'
  | 'finish_countersign'
  | 'seal'
  | 'publish';

export const DOC_ALLOWED_TRANSITIONS: Record<DocStatus, Partial<Record<DocAction, DocStatus>>> = {
  draft: { submit: 'submitted' },
  submitted: { finalize: 'finalized' },
  finalized: { start_vote: 'voting' },
  voting: { start_countersign: 'countersigning' },
  countersigning: { finish_countersign: 'ready_to_seal' },
  // 关键业务规则：发文会签完直接进入待盖章，不走用章审批模块
  ready_to_seal: { seal: 'sealed' },
  sealed: { publish: 'published' },
  published: {},
};

export function getNextDocStatus(current: DocStatus, action: DocAction): DocStatus | null {
  return DOC_ALLOWED_TRANSITIONS[current]?.[action] ?? null;
}

export function getDocProgressStep(status: DocStatus): number {
  const index = DOC_STATUS_ORDER.indexOf(status);
  return index >= 0 ? index : 0;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `¥${safe.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface FundSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  publishedIncome: number;
  publishedExpense: number;
  publishedBalance: number;
  pendingApprovalCount: number;
  approvedWaitingPublishCount: number;
}

export function computeFundSummary(records: FundRecord[]): FundSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let publishedIncome = 0;
  let publishedExpense = 0;
  let pendingApprovalCount = 0;
  let approvedWaitingPublishCount = 0;

  for (const r of records) {
    if (r.type === 'income') {
      totalIncome += r.amount;
      if (r.status === 'published') publishedIncome += r.amount;
    } else {
      totalExpense += r.amount;
      if (r.status === 'published') publishedExpense += r.amount;
    }
    if (r.status === 'pending_approval') pendingApprovalCount += 1;
    if (r.status === 'approved') approvedWaitingPublishCount += 1;
  }

  return {
    totalIncome: round2(totalIncome),
    totalExpense: round2(totalExpense),
    netBalance: round2(totalIncome - totalExpense),
    publishedIncome: round2(publishedIncome),
    publishedExpense: round2(publishedExpense),
    publishedBalance: round2(publishedIncome - publishedExpense),
    pendingApprovalCount,
    approvedWaitingPublishCount,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface VoteStats {
  agree: number;
  oppose: number;
  abstain: number;
  total: number;
  passed: boolean;
}

export function computeVoteStats(
  votes: Array<{ choice: 'agree' | 'oppose' | 'abstain' }>,
  quorum = 3,
): VoteStats {
  let agree = 0;
  let oppose = 0;
  let abstain = 0;
  for (const v of votes) {
    if (v.choice === 'agree') agree += 1;
    else if (v.choice === 'oppose') oppose += 1;
    else abstain += 1;
  }
  const total = agree + oppose + abstain;
  return {
    agree,
    oppose,
    abstain,
    total,
    passed: agree >= Math.ceil(quorum / 2) && agree > oppose,
  };
}

export interface ConsultationStats {
  totalResponses: number;
  participationRate: number;
  options: Array<{ id: string; label: string; count: number; percent: number }>;
}

export function computeConsultationStats(c: Consultation): ConsultationStats {
  const total = c.options.reduce((sum, opt) => sum + opt.count, 0);
  const participationRate =
    c.totalHouseholds > 0 ? Math.min(100, Math.round((total / c.totalHouseholds) * 100)) : 0;
  return {
    totalResponses: total,
    participationRate,
    options: c.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
      count: opt.count,
      percent: total > 0 ? Math.round((opt.count / total) * 100) : 0,
    })),
  };
}

export interface TodoItem {
  id: string;
  category: 'docs' | 'issues' | 'meetings' | 'seals' | 'funds' | 'consultations' | 'profile' | 'agreement';
  label: string;
  title: string;
  subtitle: string;
  targetSection: NavSection;
  targetId?: string;
  actionLabel: string;
  urgent?: boolean;
}

export interface TodoCounts {
  docs: number;
  issues: number;
  meetings: number;
  seals: number;
  funds: number;
  consultations: number;
  unreadNotifications: number;
  agreementPending: boolean;
  needsHouseBinding: boolean;
  committeeTotal: number;
  residentTotal: number;
  residentItems: TodoItem[];
  committeeItems: TodoItem[];
}

export function isDocActionable(doc: OfficialDoc, userName: string): boolean {
  if (doc.status === 'draft' || doc.status === 'submitted' || doc.status === 'finalized') {
    return true;
  }
  if (doc.status === 'voting') {
    return !doc.votes.some((v) => v.memberName === userName);
  }
  if (doc.status === 'countersigning') {
    return doc.countersigns.some((c) => !c.signed);
  }
  if (doc.status === 'ready_to_seal' || doc.status === 'sealed') {
    return true;
  }
  return false;
}

export function isIssueActionable(issue: Issue, userName: string): boolean {
  if (issue.status === 'proposed' || issue.status === 'discussing') return true;
  if (issue.status === 'consulting' && !issue.aiSummary) return true;
  if (issue.status === 'voting') {
    return !issue.votes.some((v) => v.memberName === userName);
  }
  if (issue.status === 'approved' && !issue.linkedDocId) return true;
  return false;
}

export function isMeetingActionable(meeting: Meeting, userName: string): boolean {
  if (meeting.status === 'upcoming') {
    const me = meeting.attendees.find((a) => a.name === userName);
    return !me || me.rsvp === 'pending';
  }
  if (meeting.status === 'ongoing') {
    const me = meeting.attendees.find((a) => a.name === userName);
    return !me || !me.checkedIn;
  }
  if (meeting.status === 'completed') {
    return !meeting.minutes || meeting.minutes.trim().length === 0;
  }
  return false;
}

export function isSealActionable(seal: SealRequest): boolean {
  return seal.status === 'pending' || seal.status === 'approved' || seal.status === 'sealed';
}

export function isFundActionable(fund: FundRecord): boolean {
  return fund.status === 'pending_approval' || fund.status === 'approved';
}

export function computeTodos(state: Pick<
  AppState,
  | 'currentCommunityId'
  | 'currentUser'
  | 'communities'
  | 'houses'
  | 'docs'
  | 'issues'
  | 'meetings'
  | 'seals'
  | 'funds'
  | 'consultations'
  | 'notifications'
>): TodoCounts {
  const cid = state.currentCommunityId;
  const userName = state.currentUser.name;
  const community: Community | undefined = state.communities.find((c) => c.id === cid);

  const docs = state.docs.filter((d) => d.communityId === cid);
  const issues = state.issues.filter((i) => i.communityId === cid);
  const meetings = state.meetings.filter((m) => m.communityId === cid);
  const seals = state.seals.filter((s) => s.communityId === cid);
  const funds = state.funds.filter((f) => f.communityId === cid);
  const consultations = state.consultations.filter((c) => c.communityId === cid);
  const houses = state.houses.filter((h) => h.communityId === cid);
  const notifications = state.notifications.filter(
    (n) =>
      n.communityId === cid &&
      (n.roleScope === 'all' || n.roleScope === state.currentUser.role),
  );

  const agreementPending = Boolean(
    community && state.currentUser.agreementVersionAccepted !== community.agreementVersion,
  );
  const hasApprovedOrPendingHouse = houses.some(
    (h) => h.status === 'approved' || h.status === 'pending',
  );
  const needsHouseBinding = !hasApprovedOrPendingHouse;

  const committeeItems: TodoItem[] = [];
  for (const d of docs) {
    if (isDocActionable(d, userName)) {
      const actionMap: Record<DocStatus, string> = {
        draft: '继续起草',
        submitted: '定稿审核',
        finalized: '发起表决',
        voting: '参与表决',
        countersigning: '去会签',
        ready_to_seal: '直接盖章',
        sealed: '发布公示',
        published: '查看',
      };
      committeeItems.push({
        id: `todo-doc-${d.id}`,
        category: 'docs',
        label: '发文',
        title: d.title,
        subtitle: `${d.docNumber} · ${DOC_STATUS_LABELS[d.status]}`,
        targetSection: 'docs',
        targetId: d.id,
        actionLabel: actionMap[d.status],
        urgent: d.status === 'ready_to_seal' || d.status === 'countersigning' || d.status === 'voting',
      });
    }
  }
  for (const i of issues) {
    if (isIssueActionable(i, userName)) {
      const label =
        i.status === 'approved'
          ? '转起草发文'
          : i.status === 'consulting'
            ? 'AI 汇总意见'
            : i.status === 'voting'
              ? '参与表决'
              : '进入讨论';
      committeeItems.push({
        id: `todo-issue-${i.id}`,
        category: 'issues',
        label: '议题',
        title: i.title,
        subtitle: `${i.category} · ${ISSUE_STATUS_LABELS[i.status]}`,
        targetSection: 'issues',
        targetId: i.id,
        actionLabel: label,
        urgent: i.status === 'voting' || i.status === 'approved',
      });
    }
  }
  for (const m of meetings) {
    if (isMeetingActionable(m, userName)) {
      const actionLabel =
        m.status === 'ongoing' ? '去签到' : m.status === 'completed' ? '补录纪要' : '确认参会';
      committeeItems.push({
        id: `todo-meeting-${m.id}`,
        category: 'meetings',
        label: '会议',
        title: m.title,
        subtitle: `${m.date} ${m.timeRange} · ${m.location}`,
        targetSection: 'meetings',
        targetId: m.id,
        actionLabel,
        urgent: m.status === 'ongoing',
      });
    }
  }
  for (const s of seals) {
    if (isSealActionable(s)) {
      const actionLabel =
        s.status === 'pending' ? '去审批' : s.status === 'approved' ? '去盖章' : '留存归档';
      committeeItems.push({
        id: `todo-seal-${s.id}`,
        category: 'seals',
        label: '用章',
        title: s.title,
        subtitle: `${s.fileType} · ${SEAL_STATUS_LABELS[s.status]}`,
        targetSection: 'seals',
        targetId: s.id,
        actionLabel,
        urgent: s.status === 'pending',
      });
    }
  }
  for (const f of funds) {
    if (isFundActionable(f)) {
      const actionLabel = f.status === 'pending_approval' ? '审批账目' : '发布公示';
      committeeItems.push({
        id: `todo-fund-${f.id}`,
        category: 'funds',
        label: '公共收益',
        title: f.title,
        subtitle: `${f.type === 'income' ? '收入' : '支出'} ${formatCurrency(f.amount)}`,
        targetSection: 'funds',
        targetId: f.id,
        actionLabel,
        urgent: f.status === 'pending_approval',
      });
    }
  }

  const residentItems: TodoItem[] = [];
  if (agreementPending && community) {
    residentItems.push({
      id: `todo-agreement-${community.id}`,
      category: 'agreement',
      label: '协议更新',
      title: `请确认《住户服务协议》${community.agreementVersion} 版`,
      subtitle: `更新于 ${community.agreementUpdatedAt}`,
      targetSection: 'profile',
      actionLabel: '去确认',
      urgent: true,
    });
  }
  if (needsHouseBinding) {
    residentItems.push({
      id: `todo-house-${cid}`,
      category: 'profile',
      label: '绑定房屋',
      title: '尚未绑定本小区房屋',
      subtitle: '绑定后可参与业主意见征询与表决',
      targetSection: 'profile',
      targetId: 'bind-house',
      actionLabel: '去绑定',
      urgent: true,
    });
  }
  for (const h of houses) {
    if (h.status === 'rejected') {
      residentItems.push({
        id: `todo-house-rej-${h.id}`,
        category: 'profile',
        label: '房屋核验',
        title: `${h.building}${h.unit}${h.room} 绑定未通过`,
        subtitle: h.reviewNote || '请核对业主信息后重新提交',
        targetSection: 'profile',
        targetId: h.id,
        actionLabel: '重新提交',
        urgent: true,
      });
    }
  }
  const openConsultations = consultations.filter((c) => c.status === 'open' && !c.myChoiceId);
  for (const c of openConsultations) {
    residentItems.push({
      id: `todo-consult-${c.id}`,
      category: 'consultations',
      label: '意见征询',
      title: c.title,
      subtitle: `截止 ${c.deadline} · ${c.targetScope}`,
      targetSection: 'consultations',
      targetId: c.id,
      actionLabel: '去发表意见',
      urgent: true,
    });
  }

  const docsCount = committeeItems.filter((x) => x.category === 'docs').length;
  const issuesCount = committeeItems.filter((x) => x.category === 'issues').length;
  const meetingsCount = committeeItems.filter((x) => x.category === 'meetings').length;
  const sealsCount = committeeItems.filter((x) => x.category === 'seals').length;
  const fundsCount = committeeItems.filter((x) => x.category === 'funds').length;
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return {
    docs: docsCount,
    issues: issuesCount,
    meetings: meetingsCount,
    seals: sealsCount,
    funds: fundsCount,
    consultations: openConsultations.length,
    unreadNotifications,
    agreementPending,
    needsHouseBinding,
    committeeTotal: docsCount + issuesCount + meetingsCount + sealsCount + fundsCount,
    residentTotal: residentItems.length,
    residentItems,
    committeeItems,
  };
}

export function validatePhone(phone: string): string | null {
  const cleaned = phone.trim().replace(/\s+/g, '');
  if (!cleaned) return '请输入手机号';
  if (!/^1\d{10}$/.test(cleaned)) return '请输入 11 位有效手机号';
  return null;
}

export function validateCode(code: string): string | null {
  const cleaned = code.trim();
  if (!cleaned) return '请输入短信验证码';
  if (!/^\d{4,6}$/.test(cleaned)) return '验证码应为 4 到 6 位数字';
  return null;
}

export function validateHouseForm(form: Pick<HouseBinding, 'building' | 'unit' | 'room' | 'ownerName' | 'phone'>): string | null {
  if (!form.building.trim() || !form.unit.trim() || !form.room.trim()) {
    return '请选择完整的楼栋、单元和房号';
  }
  if (!form.ownerName.trim() || form.ownerName.trim().length < 2) {
    return '请填写业主真实姓名（至少 2 个字）';
  }
  return validatePhone(form.phone);
}

export function filterByQueryAndStatus<T extends { status?: string }>(
  items: T[],
  query: string,
  status: string,
  getText: (item: T) => string,
): T[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (status !== 'all' && item.status !== status) return false;
    if (!q) return true;
    return getText(item).toLowerCase().includes(q);
  });
}

export function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

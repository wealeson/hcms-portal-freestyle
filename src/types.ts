export type UserRole = 'resident' | 'committee';

export type AiMode = 'normal' | 'unavailable' | 'insufficient_credits';

export type DemoScenario =
  | 'daily'
  | 'new_resident'
  | 'agreement_pending'
  | 'ai_unavailable'
  | 'ai_low_credits'
  | 'empty_state';

export type NavSection =
  | 'overview'
  | 'feed'
  | 'notices'
  | 'consultations'
  | 'notifications'
  | 'profile'
  | 'docs'
  | 'issues'
  | 'meetings'
  | 'seals'
  | 'funds';

export interface HouseBinding {
  id: string;
  communityId: string;
  building: string;
  unit: string;
  room: string;
  ownerName: string;
  relation: '业主本人' | '家人' | '租户';
  phone: string;
  areaSqm: number;
  status: 'approved' | 'pending' | 'rejected';
  submittedAt: string;
  reviewNote?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  title: string;
  canPublishArticle: boolean;
  agreementVersionAccepted: string;
  largeTextMode: boolean;
  notifyInApp: boolean;
  notifySms: boolean;
}

export interface Attachment {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'doc' | 'xls' | 'img';
  uploadedAt: string;
  previewText?: string;
}

export type DocStatus =
  | 'draft'
  | 'submitted'
  | 'finalized'
  | 'voting'
  | 'countersigning'
  | 'ready_to_seal'
  | 'sealed'
  | 'published';

export interface DocVersion {
  version: string;
  savedAt: string;
  author: string;
  note: string;
  title: string;
  body: string;
}

export interface VoteRecord {
  memberName: string;
  memberTitle: string;
  choice: 'agree' | 'oppose' | 'abstain';
  comment?: string;
  votedAt: string;
}

export interface CountersignRecord {
  memberName: string;
  memberTitle: string;
  signed: boolean;
  signedAt?: string;
}

export interface OfficialDoc {
  id: string;
  communityId: string;
  docNumber: string;
  title: string;
  category: '通知' | '决议' | '公告' | '函件';
  summary: string;
  body: string;
  issuer: string;
  author: string;
  status: DocStatus;
  createdAt: string;
  updatedAt: string;
  sourceIssueId?: string;
  versions: DocVersion[];
  attachments: Attachment[];
  votes: VoteRecord[];
  countersigns: CountersignRecord[];
  stampedFileName?: string;
  stampedAt?: string;
  publishedAt?: string;
  noticeScope?: string;
}

export type IssueStatus =
  | 'proposed'
  | 'discussing'
  | 'consulting'
  | 'voting'
  | 'approved'
  | 'rejected'
  | 'drafted';

export interface IssueComment {
  id: string;
  author: string;
  roleLabel: string;
  content: string;
  createdAt: string;
}

export interface Issue {
  id: string;
  communityId: string;
  title: string;
  category: '设施修缮' | '公共收益' | '物业管理' | '规约修订' | '环境绿化';
  summary: string;
  background: string;
  proposal: string;
  proposer: string;
  status: IssueStatus;
  createdAt: string;
  comments: IssueComment[];
  consultationId?: string;
  aiSummary?: {
    generatedAt: string;
    totalOpinions: number;
    supportRate: number;
    keySupports: string[];
    keyConcerns: string[];
    suggestions: string[];
    conclusion: string;
  };
  votes: VoteRecord[];
  linkedDocId?: string;
}

export type MeetingStatus = 'upcoming' | 'ongoing' | 'completed';

export interface MeetingAgendaItem {
  id: string;
  order: number;
  title: string;
  presenter: string;
  durationMin: number;
  note?: string;
}

export interface MeetingAttendee {
  name: string;
  title: string;
  rsvp: 'going' | 'absent' | 'pending';
  checkedIn: boolean;
  checkedInAt?: string;
}

export interface Meeting {
  id: string;
  communityId: string;
  title: string;
  date: string;
  timeRange: string;
  location: string;
  host: string;
  status: MeetingStatus;
  agenda: MeetingAgendaItem[];
  attendees: MeetingAttendee[];
  minutes?: string;
  minutesSavedAt?: string;
}

export type SealStatus = 'pending' | 'approved' | 'rejected' | 'sealed' | 'archived';

export interface SealRequest {
  id: string;
  communityId: string;
  title: string;
  fileType: '合同' | '委托书' | '证明' | '其他';
  fileName: string;
  fileSize: string;
  copies: number;
  purpose: string;
  applicant: string;
  submittedAt: string;
  status: SealStatus;
  approverNote?: string;
  approvedAt?: string;
  stampedFileName?: string;
  sealedAt?: string;
  archivedAt?: string;
}

export type FundType = 'income' | 'expense';
export type FundStatus = 'draft' | 'pending_approval' | 'approved' | 'published';

export interface FundRecord {
  id: string;
  communityId: string;
  title: string;
  type: FundType;
  category: string;
  amount: number;
  date: string;
  counterparty: string;
  summary: string;
  status: FundStatus;
  proofFile?: string;
  createdBy: string;
  approverNote?: string;
  publishedAt?: string;
}

export interface Article {
  id: string;
  communityId: string;
  title: string;
  category: '工程进展' | '社区生活' | '政策解读' | '工作简报';
  summary: string;
  content: string;
  coverUrl: string;
  author: string;
  authorRole: string;
  date: string;
  status: 'draft' | 'published';
  isMyArticle?: boolean;
  views: number;
}

export interface ConsultationOption {
  id: string;
  label: string;
  count: number;
}

export interface ConsultationResponse {
  id: string;
  residentName: string;
  building: string;
  choiceLabel: string;
  opinion: string;
  createdAt: string;
}

export interface Consultation {
  id: string;
  communityId: string;
  title: string;
  summary: string;
  category: '设施改造' | '财务支出' | '服务标准' | '规约调整';
  deadline: string;
  status: 'open' | 'closed';
  targetScope: string;
  totalHouseholds: number;
  options: ConsultationOption[];
  responses: ConsultationResponse[];
  myChoiceId?: string;
  myOpinion?: string;
  linkedIssueId?: string;
}

export interface NotificationItem {
  id: string;
  communityId: string;
  roleScope: 'all' | UserRole;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  targetSection: NavSection;
  targetId?: string;
}

export interface Community {
  id: string;
  name: string;
  district: string;
  address: string;
  households: number;
  committeeTerm: string;
  buildings: string[];
  heroImage: string;
  agreementVersion: string;
  agreementUpdatedAt: string;
  agreementSummary: string[];
  aiCredits: number;
}

export interface AppState {
  isAuthenticated: boolean;
  currentCommunityId: string;
  currentUser: UserProfile;
  demoScenario: DemoScenario;
  aiMode: AiMode;
  communities: Community[];
  houses: HouseBinding[];
  docs: OfficialDoc[];
  issues: Issue[];
  meetings: Meeting[];
  seals: SealRequest[];
  funds: FundRecord[];
  articles: Article[];
  consultations: Consultation[];
  notifications: NotificationItem[];
}

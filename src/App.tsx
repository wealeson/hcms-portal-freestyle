import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppState,
  Article,
  DemoScenario,
  FundRecord,
  HouseBinding,
  Issue,
  Meeting,
  NavSection,
  OfficialDoc,
  SealRequest,
  UserProfile,
  UserRole,
} from './types';
import { DEMO_USERS, createInitialState } from './data/seedData';
import { computeTodos, todayDateString } from './lib/governance';
import {
  AgreementModal,
  CommunitySwitcherModal,
  HouseBindingWizard,
  LoginScreen,
} from './components/auth/AuthScreens';
import { AppShell } from './components/layout/AppShell';
import { ResidentOverview } from './components/resident/ResidentOverview';
import { FeedAndArticles } from './components/resident/FeedAndArticles';
import { ConsultationsView, NoticesView } from './components/resident/NoticesAndConsultations';
import { NotificationsView, ProfileView } from './components/resident/NotificationsAndProfile';
import { CommitteeOverview } from './components/committee/CommitteeOverview';
import { DocsView } from './components/committee/DocsView';
import { IssuesView } from './components/committee/IssuesView';
import { MeetingsView } from './components/committee/MeetingsView';
import { SealsView } from './components/committee/SealsView';
import { FundsView } from './components/committee/FundsView';

const STORAGE_KEY = 'hcms_portal_state_v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.communities) || !parsed.currentUser) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [communityModalOpen, setCommunityModalOpen] = useState(false);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [houseWizardOpen, setHouseWizardOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted storage environments
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('text-scale-large', state.currentUser.largeTextMode);
  }, [state.currentUser.largeTextMode]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  const currentCommunity = useMemo(
    () => state.communities.find((c) => c.id === state.currentCommunityId) || state.communities[0],
    [state.communities, state.currentCommunityId],
  );

  const todos = useMemo(() => computeTodos(state), [state]);

  const handleNavigate = useCallback((sec: NavSection, targetId?: string) => {
    setActiveSection(sec);
    setSelectedTargetId(targetId || null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleClearInitial = useCallback(() => {
    setSelectedTargetId(null);
  }, []);

  const handleSwitchRole = (role: UserRole) => {
    const preset = DEMO_USERS[role];
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUser: {
        ...preset,
        largeTextMode: prev.currentUser.largeTextMode,
        agreementVersionAccepted:
          prev.demoScenario === 'agreement_pending' ? 'v2.0' : preset.agreementVersionAccepted,
      },
    }));
    setActiveSection('overview');
    setSelectedTargetId(null);
    showToast(`已切换为${role === 'committee' ? '业委会委员（李明华）' : '普通住户（王秀芳）'}`);
  };

  const handleSwitchCommunity = (id: string) => {
    setState((prev) => ({ ...prev, currentCommunityId: id }));
    setSelectedTargetId(null);
    const name = state.communities.find((c) => c.id === id)?.name || '';
    showToast(`已切换到「${name}」`);
  };

  const handleApplyScenario = (scenario: DemoScenario) => {
    const fresh = createInitialState();
    if (scenario === 'daily') {
      setState((prev) => ({
        ...fresh,
        currentCommunityId: prev.currentCommunityId,
        currentUser: { ...DEMO_USERS[prev.currentUser.role], largeTextMode: prev.currentUser.largeTextMode },
        demoScenario: 'daily',
        aiMode: 'normal',
      }));
      setActiveSection('overview');
      showToast('已切换到「日常办理」演示场景');
      return;
    }

    if (scenario === 'new_resident') {
      setState({
        ...fresh,
        currentUser: { ...DEMO_USERS.resident },
        houses: [],
        demoScenario: 'new_resident',
        aiMode: 'normal',
      });
      setActiveSection('overview');
      showToast('已切换到「新住户待绑房」场景');
      return;
    }

    if (scenario === 'agreement_pending') {
      setState((prev) => ({
        ...prev,
        currentUser: { ...prev.currentUser, agreementVersionAccepted: 'v2.0' },
        demoScenario: 'agreement_pending',
      }));
      setAgreementModalOpen(true);
      showToast('已触发新版协议待确认场景');
      return;
    }

    if (scenario === 'ai_unavailable') {
      setState((prev) => ({
        ...prev,
        currentUser: { ...DEMO_USERS.committee },
        demoScenario: 'ai_unavailable',
        aiMode: 'unavailable',
      }));
      setActiveSection('docs');
      showToast('已切换为「AI 不可用」场景，打开 AI 助手可查看原因提示');
      return;
    }

    if (scenario === 'ai_low_credits') {
      setState((prev) => ({
        ...prev,
        currentUser: { ...DEMO_USERS.committee },
        demoScenario: 'ai_low_credits',
        aiMode: 'insufficient_credits',
      }));
      setActiveSection('docs');
      showToast('已切换为「AI 点数不足」场景');
      return;
    }

    if (scenario === 'empty_state') {
      setState((prev) => ({
        ...prev,
        demoScenario: 'empty_state',
        docs: [],
        issues: [],
        meetings: [],
        seals: [],
        funds: [],
        articles: [],
        consultations: [],
        notifications: [],
        houses: [],
      }));
      showToast('已切换到「空列表状态」演示，可随时点重置恢复数据');
    }
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    setActiveSection('overview');
    setSelectedTargetId(null);
    showToast('已重置全部演示数据');
  };

  const handleLogin = (phone: string, role: UserRole) => {
    const preset = DEMO_USERS[role];
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUser: { ...preset, phone },
    }));
    setActiveSection('overview');
    showToast(`欢迎回来，${preset.name}`);
  };

  const handleLogout = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  };

  const handleConsumeCredits = (amount: number) => {
    setState((prev) => ({
      ...prev,
      communities: prev.communities.map((c) =>
        c.id === prev.currentCommunityId ? { ...c, aiCredits: Math.max(0, c.aiCredits - amount) } : c,
      ),
    }));
  };

  const handleSaveDoc = (doc: OfficialDoc) => {
    setState((prev) => {
      const exists = prev.docs.some((d) => d.id === doc.id);
      return {
        ...prev,
        docs: exists ? prev.docs.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...prev.docs],
      };
    });
  };

  const handleSaveIssue = (issue: Issue) => {
    setState((prev) => {
      const exists = prev.issues.some((i) => i.id === issue.id);
      return {
        ...prev,
        issues: exists ? prev.issues.map((i) => (i.id === issue.id ? issue : i)) : [issue, ...prev.issues],
      };
    });
  };

  const handleConvertIssueToDoc = (issue: Issue) => {
    const docId = `doc-from-${Date.now()}`;
    const nextNum = state.docs.filter((d) => d.communityId === currentCommunity.id).length + 24;
    const newDoc: OfficialDoc = {
      id: docId,
      communityId: currentCommunity.id,
      docNumber: `${currentCommunity.name.slice(0, 1)}业发〔2026〕${nextNum}号`,
      title: `关于落实「${issue.title}」的通知`,
      category: '通知',
      summary: issue.summary,
      body: `各位业主、住户：\n\n经业委会审议通过，现就「${issue.title}」实施安排通知如下：\n\n${issue.proposal}\n\n如有疑问，请随时联系业委会办公室或物业值班室。`,
      issuer: `${currentCommunity.name}业主委员会`,
      author: state.currentUser.name,
      status: 'draft',
      sourceIssueId: issue.id,
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
      versions: [
        {
          version: 'V1.0',
          savedAt: `${todayDateString()} 刚刚`,
          author: state.currentUser.name,
          note: '由已通过议题一键转化起草',
          title: `关于落实「${issue.title}」的通知`,
          body: issue.proposal,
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

    setState((prev) => ({
      ...prev,
      docs: [newDoc, ...prev.docs],
      issues: prev.issues.map((i) =>
        i.id === issue.id ? { ...i, status: 'drafted', linkedDocId: docId } : i,
      ),
    }));
    setActiveSection('docs');
    setSelectedTargetId(docId);
    showToast('已由议题自动生成发文草稿');
  };

  const handleCreateConsultationFromIssue = (issue: Issue) => {
    const conId = `con-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      consultations: [
        {
          id: conId,
          communityId: currentCommunity.id,
          title: `${issue.title}方案意见征询`,
          summary: issue.proposal,
          category: '设施改造',
          deadline: '2027-01-20',
          status: 'open',
          targetScope: '全体业主与住户',
          totalHouseholds: currentCommunity.households,
          linkedIssueId: issue.id,
          options: [
            { id: 'opt-agree', label: '赞成该方案', count: 1 },
            { id: 'opt-adjust', label: '建议调整细节', count: 0 },
            { id: 'opt-oppose', label: '暂不同意', count: 0 },
          ],
          responses: [],
        },
        ...prev.consultations,
      ],
      issues: prev.issues.map((i) =>
        i.id === issue.id ? { ...i, status: 'consulting', consultationId: conId } : i,
      ),
    }));
    showToast('已向住户端发起业主意见征询');
  };

  const handleSaveMeeting = (meeting: Meeting) => {
    setState((prev) => {
      const exists = prev.meetings.some((m) => m.id === meeting.id);
      return {
        ...prev,
        meetings: exists ? prev.meetings.map((m) => (m.id === meeting.id ? meeting : m)) : [meeting, ...prev.meetings],
      };
    });
  };

  const handleSaveSeal = (seal: SealRequest) => {
    setState((prev) => {
      const exists = prev.seals.some((s) => s.id === seal.id);
      return {
        ...prev,
        seals: exists ? prev.seals.map((s) => (s.id === seal.id ? seal : s)) : [seal, ...prev.seals],
      };
    });
  };

  const handleSaveFund = (fund: FundRecord) => {
    setState((prev) => {
      const exists = prev.funds.some((f) => f.id === fund.id);
      return {
        ...prev,
        funds: exists ? prev.funds.map((f) => (f.id === fund.id ? fund : f)) : [fund, ...prev.funds],
      };
    });
  };

  const handleSaveArticle = (article: Article) => {
    setState((prev) => {
      const exists = prev.articles.some((a) => a.id === article.id);
      return {
        ...prev,
        articles: exists ? prev.articles.map((a) => (a.id === article.id ? article : a)) : [article, ...prev.articles],
      };
    });
  };

  const handleDeleteArticle = (id: string) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
    }));
  };

  const handleSubmitOpinion = (consultationId: string, choiceId: string, opinion: string) => {
    setState((prev) => ({
      ...prev,
      consultations: prev.consultations.map((c) => {
        if (c.id !== consultationId) return c;
        const chosenOpt = c.options.find((o) => o.id === choiceId);
        return {
          ...c,
          myChoiceId: choiceId,
          myOpinion: opinion,
          options: c.options.map((o) => (o.id === choiceId ? { ...o, count: o.count + 1 } : o)),
          responses: [
            {
              id: `res-${Date.now()}`,
              residentName: prev.currentUser.name,
              building: '3栋',
              choiceLabel: chosenOpt?.label || '已选择',
              opinion,
              createdAt: `${todayDateString()} 刚刚`,
            },
            ...c.responses,
          ],
        };
      }),
    }));
  };

  const handleAddHouse = (house: Omit<HouseBinding, 'id'>) => {
    setState((prev) => ({
      ...prev,
      houses: [{ ...house, id: `h-${Date.now()}` }, ...prev.houses],
    }));
    showToast('房屋绑定申请已提交，当前状态：审核中');
  };

  const handleUpdateHouseStatus = (id: string, status: HouseBinding['status'], note: string) => {
    setState((prev) => ({
      ...prev,
      houses: prev.houses.map((h) => (h.id === id ? { ...h, status, reviewNote: note } : h)),
    }));
    showToast(`已更新房屋审核状态为「${status === 'approved' ? '已通过' : status === 'pending' ? '审核中' : '未通过'}」`);
  };

  const handleConfirmAgreement = () => {
    setState((prev) => ({
      ...prev,
      currentUser: {
        ...prev.currentUser,
        agreementVersionAccepted: currentCommunity.agreementVersion,
      },
    }));
    showToast('已确认最新《住户服务协议》');
  };

  const handleUpdateSettings = (
    patch: Partial<Pick<UserProfile, 'largeTextMode' | 'notifyInApp' | 'notifySms'>>,
  ) => {
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, ...patch },
    }));
    if (typeof patch.largeTextMode === 'boolean') {
      showToast(patch.largeTextMode ? '已开启大字模式' : '已恢复标准字号');
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.communityId === prev.currentCommunityId ? { ...n, read: true } : n,
      ),
    }));
    showToast('已将全部消息标为已读');
  };

  if (!state.isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const publishedNotices = state.docs.filter(
    (d) => d.communityId === currentCommunity.id && d.status === 'published',
  );

  return (
    <>
      <AppShell
        community={currentCommunity}
        communities={state.communities}
        user={state.currentUser}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        todos={todos}
        onOpenCommunitySwitch={() => setCommunityModalOpen(true)}
        demoScenario={state.demoScenario}
        aiMode={state.aiMode}
        onSwitchRole={handleSwitchRole}
        onSwitchCommunity={handleSwitchCommunity}
        onApplyScenario={handleApplyScenario}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      >
        {activeSection === 'overview' && state.currentUser.role === 'resident' ? (
          <ResidentOverview
            community={currentCommunity}
            user={state.currentUser}
            todos={todos}
            recentNotices={publishedNotices}
            onNavigate={handleNavigate}
            onOpenAgreement={() => setAgreementModalOpen(true)}
            onStartBindHouse={() => setHouseWizardOpen(true)}
          />
        ) : null}

        {activeSection === 'overview' && state.currentUser.role === 'committee' ? (
          <CommitteeOverview
            community={currentCommunity}
            user={state.currentUser}
            todos={todos}
            meetings={state.meetings}
            docs={state.docs}
            onNavigate={handleNavigate}
          />
        ) : null}

        {activeSection === 'feed' ? (
          <FeedAndArticles
            communityId={currentCommunity.id}
            user={state.currentUser}
            articles={state.articles}
            onSaveArticle={handleSaveArticle}
            onDeleteArticle={handleDeleteArticle}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'notices' ? (
          <NoticesView
            community={currentCommunity}
            docs={state.docs}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'consultations' ? (
          <ConsultationsView
            community={currentCommunity}
            user={state.currentUser}
            consultations={state.consultations}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onSubmitOpinion={handleSubmitOpinion}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'notifications' ? (
          <NotificationsView
            communityId={currentCommunity.id}
            user={state.currentUser}
            notifications={state.notifications}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onNavigate={handleNavigate}
          />
        ) : null}

        {activeSection === 'profile' ? (
          <ProfileView
            community={currentCommunity}
            user={state.currentUser}
            houses={state.houses}
            consultations={state.consultations}
            articles={state.articles}
            onStartBindHouse={() => setHouseWizardOpen(true)}
            onUpdateHouseStatus={handleUpdateHouseStatus}
            onOpenAgreement={() => setAgreementModalOpen(true)}
            onUpdateSettings={handleUpdateSettings}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        ) : null}

        {activeSection === 'docs' ? (
          <DocsView
            community={currentCommunity}
            user={state.currentUser}
            docs={state.docs}
            aiMode={state.aiMode}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onSaveDoc={handleSaveDoc}
            onConsumeCredits={handleConsumeCredits}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'issues' ? (
          <IssuesView
            community={currentCommunity}
            user={state.currentUser}
            issues={state.issues}
            consultations={state.consultations}
            aiMode={state.aiMode}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onSaveIssue={handleSaveIssue}
            onConvertToDoc={handleConvertIssueToDoc}
            onCreateConsultation={handleCreateConsultationFromIssue}
            onConsumeCredits={handleConsumeCredits}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'meetings' ? (
          <MeetingsView
            community={currentCommunity}
            user={state.currentUser}
            meetings={state.meetings}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onSaveMeeting={handleSaveMeeting}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'seals' ? (
          <SealsView
            community={currentCommunity}
            user={state.currentUser}
            seals={state.seals}
            initialSelectedId={selectedTargetId}
            onClearInitial={handleClearInitial}
            onSaveSeal={handleSaveSeal}
            onToast={showToast}
          />
        ) : null}

        {activeSection === 'funds' ? (
          <FundsView
            community={currentCommunity}
            user={state.currentUser}
            funds={state.funds}
            onSaveFund={handleSaveFund}
            onToast={showToast}
          />
        ) : null}
      </AppShell>

      <CommunitySwitcherModal
        open={communityModalOpen}
        onClose={() => setCommunityModalOpen(false)}
        communities={state.communities}
        currentCommunityId={currentCommunity.id}
        onSelect={handleSwitchCommunity}
      />

      <AgreementModal
        open={agreementModalOpen}
        onClose={() => setAgreementModalOpen(false)}
        community={currentCommunity}
        acceptedVersion={state.currentUser.agreementVersionAccepted}
        onConfirm={handleConfirmAgreement}
      />

      <HouseBindingWizard
        open={houseWizardOpen}
        onClose={() => setHouseWizardOpen(false)}
        community={currentCommunity}
        defaultPhone={state.currentUser.phone}
        defaultName={state.currentUser.name}
        onSubmitHouse={handleAddHouse}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 bg-ink text-white text-[14px] rounded-lg shadow-lg max-w-[90vw] text-center"
        >
          {toast}
        </div>
      ) : null}
    </>
  );
}

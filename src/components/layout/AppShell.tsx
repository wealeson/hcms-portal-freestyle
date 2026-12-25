import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarClock,
  ChevronDown,
  FileSignature,
  FileText,
  Home,
  MessageSquareText,
  MoreHorizontal,
  Newspaper,
  RotateCcw,
  SlidersHorizontal,
  Stamp,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AiMode,
  Community,
  DemoScenario,
  NavSection,
  UserProfile,
  UserRole,
} from '../../types';
import type { TodoCounts } from '../../lib/governance';
import { Button, Modal } from '../ui/Primitives';

interface NavItem {
  key: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppShell({
  community,
  communities,
  user,
  activeSection,
  onNavigate,
  todos,
  onOpenCommunitySwitch,
  demoScenario,
  aiMode,
  onSwitchRole,
  onSwitchCommunity,
  onApplyScenario,
  onResetDemo,
  onLogout,
  children,
}: {
  community: Community;
  communities: Community[];
  user: UserProfile;
  activeSection: NavSection;
  onNavigate: (sec: NavSection, targetId?: string) => void;
  todos: TodoCounts;
  onOpenCommunitySwitch: () => void;
  demoScenario: DemoScenario;
  aiMode: AiMode;
  onSwitchRole: (role: UserRole) => void;
  onSwitchCommunity: (id: string) => void;
  onApplyScenario: (scenario: DemoScenario) => void;
  onResetDemo: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const isCommittee = user.role === 'committee';

  const residentNav: NavItem[] = [
    { key: 'overview', label: '首页', icon: Home, badge: todos.residentTotal },
    { key: 'feed', label: '动态', icon: Newspaper },
    { key: 'notices', label: '查公示', icon: FileText },
    { key: 'consultations', label: '参与征询', icon: MessageSquareText, badge: todos.consultations },
    { key: 'notifications', label: '消息通知', icon: Bell, badge: todos.unreadNotifications },
    { key: 'profile', label: '我的', icon: User, badge: todos.agreementPending || todos.needsHouseBinding ? 1 : 0 },
  ];

  const committeeCoreNav: NavItem[] = [
    { key: 'overview', label: '办事总览', icon: Home, badge: todos.committeeTotal },
    { key: 'docs', label: '发文', icon: FileSignature, badge: todos.docs },
    { key: 'issues', label: '议题', icon: MessageSquareText, badge: todos.issues },
    { key: 'meetings', label: '会议', icon: CalendarClock, badge: todos.meetings },
    { key: 'seals', label: '用章', icon: Stamp, badge: todos.seals },
    { key: 'funds', label: '公共收益', icon: Wallet, badge: todos.funds },
  ];

  const committeeSecondaryNav: NavItem[] = [
    { key: 'feed', label: '动态与文章', icon: Newspaper },
    { key: 'notices', label: '公示栏', icon: BookOpen },
    { key: 'notifications', label: '消息通知', icon: Bell, badge: todos.unreadNotifications },
    { key: 'profile', label: '我的', icon: User },
  ];

  const mobileTabs: Array<{ key: NavSection | 'more'; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = isCommittee
    ? [
        { key: 'overview', label: '总览', icon: Home, badge: todos.committeeTotal },
        { key: 'docs', label: '发文', icon: FileSignature, badge: todos.docs },
        { key: 'issues', label: '议题', icon: MessageSquareText, badge: todos.issues },
        { key: 'more', label: '更多', icon: MoreHorizontal, badge: todos.meetings + todos.seals + todos.funds },
        { key: 'profile', label: '我的', icon: User },
      ]
    : [
        { key: 'overview', label: '首页', icon: Home, badge: todos.residentTotal },
        { key: 'feed', label: '动态', icon: Newspaper },
        { key: 'notices', label: '公示', icon: FileText },
        { key: 'consultations', label: '征询', icon: MessageSquareText, badge: todos.consultations },
        { key: 'profile', label: '我的', icon: User },
      ];

  const renderNavBtn = (item: NavItem) => {
    const active = activeSection === item.key;
    const Icon = item.icon;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onNavigate(item.key)}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
          active
            ? 'bg-pine-soft text-pine'
            : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge && item.badge > 0 ? (
          <span
            className={`text-[12px] font-mono tabular-nums px-1.5 py-0.5 rounded min-w-[22px] text-center ${
              active ? 'bg-pine text-white' : 'bg-surface-muted text-ink-secondary'
            }`}
          >
            {item.badge}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[244px] lg:fixed lg:inset-y-0 lg:left-0 bg-surface border-r border-border z-30">
        <div className="h-[58px] px-5 flex items-center border-b border-border shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="font-serif text-[20px] font-bold text-ink tracking-tight whitespace-nowrap cursor-pointer"
          >
            邻里公议
          </button>
        </div>

        <div className="px-3 pt-4 pb-3 border-b border-border shrink-0">
          <button
            type="button"
            onClick={onOpenCommunitySwitch}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-canvas hover:bg-surface-muted transition-colors text-left cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-ink truncate">{community.name}</p>
              <p className="text-[12px] text-ink-muted truncate">
                {isCommittee ? '委员工作台' : '住户端'}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="主导航">
          {isCommittee ? (
            <>
              <div className="space-y-1">{committeeCoreNav.map(renderNavBtn)}</div>
              <div className="my-4 border-t border-border" />
              <div className="space-y-1">{committeeSecondaryNav.map(renderNavBtn)}</div>
            </>
          ) : (
            <div className="space-y-1">{residentNav.map(renderNavBtn)}</div>
          )}
        </nav>

        <div className="p-3 border-t border-border space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setDemoOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-pine-soft/70 text-pine hover:bg-pine-soft text-[13px] font-medium transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              演示面板
            </span>
            <span className="text-[12px] truncate opacity-80">
              {isCommittee ? '委员' : '住户'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[244px]">
        {/* Top Bar (Desktop 58px / Mobile 48px compact to stay strictly under 15% sticky cap) */}
        <header className="sticky top-0 z-20 h-[48px] lg:h-[58px] bg-surface/95 backdrop-blur-sm border-b border-border px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenCommunitySwitch}
              className="flex items-center gap-1.5 text-[15px] font-semibold text-ink hover:text-pine transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <span className="lg:hidden font-serif font-bold">邻里公议</span>
              <span className="lg:hidden text-ink-muted font-normal">·</span>
              <span className="truncate max-w-[140px] sm:max-w-none">{community.name}</span>
              <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {isCommittee ? (
              <span className="hidden md:inline text-[13px] text-ink-muted tabular-nums whitespace-nowrap">
                AI 点数 {aiMode === 'insufficient_credits' ? 0 : community.aiCredits}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label={`消息通知，${todos.unreadNotifications} 条未读`}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              {todos.unreadNotifications > 0 ? (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[10px] font-mono leading-4 text-center tabular-nums">
                  {todos.unreadNotifications}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="lg:hidden px-2.5 min-h-[36px] rounded-lg bg-pine-soft text-pine text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              演示切换
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-pine-soft text-pine text-[13px] font-semibold inline-flex items-center justify-center">
                {user.name.slice(0, 1)}
              </span>
              <span className="text-[13px] font-medium text-ink">{user.name}</span>
            </button>
          </div>
        </header>

        {/* Main Scroll Content */}
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (60px height; total sticky = 48 + 60 = 108px = 12.8% of 844px) */}
      <nav
        aria-label="底部导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] bg-surface/95 backdrop-blur-sm border-t border-border grid grid-cols-5 items-center pb-safe"
      >
        {mobileTabs.map((tab) => {
          const isMore = tab.key === 'more';
          const active = isMore
            ? ['meetings', 'seals', 'funds', 'feed', 'notices', 'notifications'].includes(activeSection)
            : activeSection === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (isMore) setMoreOpen(true);
                else onNavigate(tab.key as NavSection);
              }}
              className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
                active ? 'text-pine' : 'text-ink-muted'
              }`}
            >
              <span className="relative">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-danger text-white text-[10px] font-mono leading-[15px] text-center tabular-nums">
                    {tab.badge}
                  </span>
                ) : null}
              </span>
              <span className="text-[11px] font-medium mt-0.5 leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Committee "More" Sheet */}
      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="更多工作模块"
        subtitle="点击直达对应事项"
      >
        <div className="divide-y divide-border">
          {[
            { key: 'meetings' as NavSection, label: '会议（议程/签到/纪要）', icon: CalendarClock, badge: todos.meetings },
            { key: 'seals' as NavSection, label: '用章（合同/委托书/证明）', icon: Stamp, badge: todos.seals },
            { key: 'funds' as NavSection, label: '公共收益管理', icon: Wallet, badge: todos.funds },
            { key: 'feed' as NavSection, label: '动态与文章（写文章/草稿）', icon: Newspaper },
            { key: 'notices' as NavSection, label: '公示栏预览', icon: BookOpen },
            { key: 'notifications' as NavSection, label: '消息通知', icon: Bell, badge: todos.unreadNotifications },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onNavigate(item.key);
                  setMoreOpen(false);
                }}
                className="w-full flex items-center justify-between py-3.5 px-2 hover:bg-canvas rounded-lg text-left cursor-pointer min-h-[52px]"
              >
                <span className="flex items-center gap-3 text-[15px] text-ink font-medium">
                  <Icon className="w-5 h-5 text-pine" aria-hidden="true" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="text-[13px] font-mono tabular-nums text-danger font-medium">
                    {item.badge} 待办
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Demo Switcher Modal */}
      <Modal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        title="演示控制面板"
        subtitle="方便评审快速切换身份、样本小区与演示场景，全站待办数字实时同步"
        footer={
          <div className="flex items-center justify-between w-full gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onResetDemo();
                setDemoOpen(false);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              重置演示数据
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onLogout();
                  setDemoOpen(false);
                }}
              >
                退出体验登录页
              </Button>
              <Button size="sm" onClick={() => setDemoOpen(false)}>
                完成
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          <div>
            <p className="text-[14px] font-semibold text-ink mb-2">1. 切换身份</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('resident');
                  setDemoOpen(false);
                }}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  user.role === 'resident'
                    ? 'border-pine bg-pine-soft/60 text-pine'
                    : 'border-border bg-surface text-ink hover:bg-canvas'
                }`}
              >
                <p className="text-[14px] font-semibold">普通住户 · 王秀芳</p>
                <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                  当前 {todos.residentTotal} 项待办
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('committee');
                  setDemoOpen(false);
                }}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  user.role === 'committee'
                    ? 'border-pine bg-pine-soft/60 text-pine'
                    : 'border-border bg-surface text-ink hover:bg-canvas'
                }`}
              >
                <p className="text-[14px] font-semibold">业委会委员 · 李明华</p>
                <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                  当前 {todos.committeeTotal} 项待办
                </p>
              </button>
            </div>
          </div>

          <div>
            <p className="text-[14px] font-semibold text-ink mb-2">2. 切换样本小区</p>
            <div className="grid grid-cols-2 gap-2">
              {communities.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSwitchCommunity(c.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    c.id === community.id
                      ? 'border-pine bg-pine-soft/60 text-pine'
                      : 'border-border bg-surface text-ink hover:bg-canvas'
                  }`}
                >
                  <p className="text-[14px] font-semibold">{c.name}</p>
                  <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                    {c.households} 户 · AI {c.aiCredits} 点
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[14px] font-semibold text-ink mb-2">3. 演示场景</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { key: 'daily' as DemoScenario, label: '日常办理（推荐）', desc: '全量样本事项与正常 AI 状态' },
                { key: 'new_resident' as DemoScenario, label: '新住户待绑房', desc: '自动切到住户端并触发绑房提醒' },
                { key: 'agreement_pending' as DemoScenario, label: '协议待更新确认', desc: '弹出新版住户服务协议确认流程' },
                { key: 'ai_unavailable' as DemoScenario, label: 'AI 不可用', desc: '展示 AI 维护原因说明与手动兜底' },
                { key: 'ai_low_credits' as DemoScenario, label: 'AI 点数不足', desc: '展示剩余 0 点时的扣点提示' },
                { key: 'empty_state' as DemoScenario, label: '空列表状态', desc: '方便验收搜索/无数据空状态页面' },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    onApplyScenario(s.key);
                    setDemoOpen(false);
                  }}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    demoScenario === s.key
                      ? 'border-pine bg-pine-soft/60'
                      : 'border-border bg-surface hover:bg-canvas'
                  }`}
                >
                  <p className="text-[14px] font-medium text-ink">{s.label}</p>
                  <p className="text-[12px] text-ink-muted mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

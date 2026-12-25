import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  ChevronRight,
  FileCheck2,
  Home,
  LogOut,
  Plus,
} from 'lucide-react';
import type {
  Article,
  Community,
  Consultation,
  HouseBinding,
  NavSection,
  NotificationItem,
  UserProfile,
} from '../../types';
import {
  Button,
  EmptyState,
  PageHeader,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

/* ── 消息通知 ────────────────────────────────────────────── */
export function NotificationsView({
  communityId,
  user,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}: {
  communityId: string;
  user: UserProfile;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (sec: NavSection, targetId?: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const scoped = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.communityId === communityId &&
          (n.roleScope === 'all' || n.roleScope === user.role),
      ),
    [notifications, communityId, user.role],
  );

  const visible = filter === 'unread' ? scoped.filter((n) => !n.read) : scoped;
  const unreadCount = scoped.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="消息通知"
        subtitle="点击通知可直接跳转对应事项办理"
        action={
          unreadCount > 0 ? (
            <Button variant="secondary" size="sm" onClick={onMarkAllRead}>
              <CheckCheck className="w-4 h-4" />
              全部标为已读
            </Button>
          ) : null
        }
      />

      <SegmentedTabs
        value={filter}
        onChange={setFilter}
        items={[
          { value: 'all', label: '全部消息', count: scoped.length },
          { value: 'unread', label: '未读', count: unreadCount },
        ]}
      />

      {visible.length === 0 ? (
        <EmptyState
          title={filter === 'unread' ? '没有未读消息' : '暂无消息通知'}
          description="有新的公示、征询邀请或待办提醒时会第一时间通知您。"
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {visible.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onMarkRead(n.id);
                  onNavigate(n.targetSection, n.targetId);
                }}
                className={`w-full px-5 py-4 text-left flex items-start justify-between gap-4 hover:bg-canvas transition-colors cursor-pointer ${
                  n.read ? 'opacity-75' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className={`text-[15px] ${n.read ? 'font-medium text-ink-secondary' : 'font-semibold text-ink'}`}>
                      {n.title}
                    </p>
                    {!n.read ? <StatusMark label="未读" tone="danger" /> : null}
                  </div>
                  <p className="text-[14px] text-ink-secondary mt-1 leading-relaxed">{n.body}</p>
                  <p className="text-[12px] text-ink-muted mt-1.5 tabular-nums">{n.createdAt}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 mt-1" aria-hidden="true" />
              </button>
            ))}
          </div>
        </SectionBlock>
      )}
    </div>
  );
}

/* ── 我的（我的房屋、我提交的、个人设置） ────────────────── */
export function ProfileView({
  community,
  user,
  houses,
  consultations,
  articles,
  onStartBindHouse,
  onUpdateHouseStatus,
  onOpenAgreement,
  onUpdateSettings,
  onLogout,
  onNavigate,
}: {
  community: Community;
  user: UserProfile;
  houses: HouseBinding[];
  consultations: Consultation[];
  articles: Article[];
  onStartBindHouse: () => void;
  onUpdateHouseStatus: (id: string, status: HouseBinding['status'], note: string) => void;
  onOpenAgreement: () => void;
  onUpdateSettings: (patch: Partial<Pick<UserProfile, 'largeTextMode' | 'notifyInApp' | 'notifySms'>>) => void;
  onLogout: () => void;
  onNavigate: (sec: NavSection, targetId?: string) => void;
}) {
  const myHouses = houses.filter((h) => h.communityId === community.id);
  const myConsultations = consultations.filter((c) => c.communityId === community.id && c.myChoiceId);
  const myArticles = articles.filter((a) => a.communityId === community.id && (a.isMyArticle || a.author === user.name));
  const agreementPending = user.agreementVersionAccepted !== community.agreementVersion;

  return (
    <div className="space-y-6">
      <PageHeader
        title="我的"
        subtitle={`${user.name} · ${user.title} · ${user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}`}
        action={
          <Button variant="secondary" onClick={onLogout}>
            <LogOut className="w-4 h-4" />
            退出登录
          </Button>
        }
      />

      {/* 我的房屋 */}
      <SectionBlock
        title="我的房屋"
        subtitle={`当前小区：${community.name}`}
        action={
          <Button size="sm" onClick={onStartBindHouse}>
            <Plus className="w-4 h-4" />
            绑定新房屋
          </Button>
        }
        padded={false}
      >
        {myHouses.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="还没有绑定本小区房屋"
              description="绑定房屋后即可参与业主意见征询、查看专属通知与投票结果。"
              actionLabel="立即绑定房屋"
              onAction={onStartBindHouse}
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {myHouses.map((h) => (
              <div key={h.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-pine-soft text-pine flex items-center justify-center shrink-0">
                    <Home className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-ink tabular-nums">
                      {h.building}{h.unit}{h.room}
                    </p>
                    <p className="text-[13px] text-ink-muted mt-0.5">
                      {h.ownerName} · {h.relation} · <span className="tabular-nums">{h.areaSqm} ㎡</span>
                    </p>
                    {h.reviewNote ? (
                      <p className="text-[12px] text-ink-muted mt-0.5">{h.reviewNote}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {h.status === 'approved' ? (
                    <StatusMark label="已通过" tone="success" />
                  ) : h.status === 'pending' ? (
                    <>
                      <StatusMark label="审核中" tone="warning" />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onUpdateHouseStatus(h.id, 'approved', '演示核验通过')}
                      >
                        模拟通过
                      </Button>
                    </>
                  ) : (
                    <StatusMark label="未通过" tone="danger" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionBlock>

      {/* 我提交的 */}
      <SectionBlock title="我提交的记录" subtitle="意见征询、房屋申请与我写的文章" padded={false}>
        <div className="divide-y divide-border">
          {myConsultations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onNavigate('consultations', c.id)}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas text-left cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink truncate">征询：{c.title}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">{c.myOpinion || '已选择态度'}</p>
              </div>
              <StatusMark label="已提交" tone="success" className="shrink-0" />
            </button>
          ))}
          {myArticles.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onNavigate('feed')}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas text-left cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink truncate">文章：{a.title}</p>
                <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">{a.date}</p>
              </div>
              <StatusMark label={a.status === 'draft' ? '草稿' : '已发布'} tone={a.status === 'draft' ? 'info' : 'success'} className="shrink-0" />
            </button>
          ))}
          {myConsultations.length === 0 && myArticles.length === 0 ? (
            <p className="p-5 text-[14px] text-ink-muted">您在本小区暂无提交过的意见或文章记录。</p>
          ) : null}
        </div>
      </SectionBlock>

      {/* 个人设置 */}
      <SectionBlock title="个人设置" padded={false}>
        <div className="divide-y divide-border">
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[15px] font-medium text-ink">大字模式（适老阅读）</p>
              <p className="text-[13px] text-ink-muted mt-0.5">开启后全站文字放大约 12%，读公示更省力</p>
            </div>
            <label className="inline-flex items-center cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={user.largeTextMode}
                onChange={(e) => onUpdateSettings({ largeTextMode: e.target.checked })}
                className="w-5 h-5 accent-[#1d5b4e]"
                aria-label="开启大字模式"
              />
            </label>
          </div>
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[15px] font-medium text-ink">站内消息提醒</p>
              <p className="text-[13px] text-ink-muted mt-0.5">接收新公示、征询邀请与审批结果</p>
            </div>
            <label className="inline-flex items-center cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={user.notifyInApp}
                onChange={(e) => onUpdateSettings({ notifyInApp: e.target.checked })}
                className="w-5 h-5 accent-[#1d5b4e]"
                aria-label="开启站内消息提醒"
              />
            </label>
          </div>
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[15px] font-medium text-ink">短信重要提醒</p>
              <p className="text-[13px] text-ink-muted mt-0.5">停水停电、重大表决截止前发送短信</p>
            </div>
            <label className="inline-flex items-center cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={user.notifySms}
                onChange={(e) => onUpdateSettings({ notifySms: e.target.checked })}
                className="w-5 h-5 accent-[#1d5b4e]"
                aria-label="开启短信重要提醒"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={onOpenAgreement}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-canvas text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="w-4 h-4 text-pine" aria-hidden="true" />
              <span className="text-[15px] font-medium text-ink">
                《住户服务协议》{community.agreementVersion} 版
              </span>
            </div>
            {agreementPending ? (
              <StatusMark label="待确认" tone="warning" />
            ) : (
              <StatusMark label="已确认" tone="success" />
            )}
          </button>
        </div>
      </SectionBlock>
    </div>
  );
}

import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  FileText,
  Home,
  MessageSquareText,
  Newspaper,
} from 'lucide-react';
import type { Community, NavSection, OfficialDoc, UserProfile } from '../../types';
import type { TodoCounts } from '../../lib/governance';
import { EmptyState, PageHeader, SectionBlock, StatusMark } from '../ui/Primitives';

export function ResidentOverview({
  community,
  user,
  todos,
  recentNotices,
  onNavigate,
  onOpenAgreement,
  onStartBindHouse,
}: {
  community: Community;
  user: UserProfile;
  todos: TodoCounts;
  recentNotices: OfficialDoc[];
  onNavigate: (sec: NavSection, targetId?: string) => void;
  onOpenAgreement: () => void;
  onStartBindHouse: () => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={`您好，${user.name}`}
        subtitle={`${community.name} · ${community.committeeTerm}`}
      />

      {/* Primary Focus: 要我处理的事 */}
      <SectionBlock
        title="要我处理的事"
        subtitle={
          todos.residentTotal > 0
            ? `共 ${todos.residentTotal} 项待处理，点击直接办理`
            : '当前没有需要您处理的事项'
        }
        padded={false}
      >
        {todos.residentItems.length === 0 ? (
          <div className="p-6 text-center text-[14px] text-ink-muted">
            所有待办均已完成，您可以随时查看最近公示或小区动态。
          </div>
        ) : (
          <div className="divide-y divide-border">
            {todos.residentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.category === 'agreement') onOpenAgreement();
                  else if (item.targetId === 'bind-house') onStartBindHouse();
                  else onNavigate(item.targetSection, item.targetId);
                }}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-canvas transition-colors cursor-pointer min-h-[68px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[12px] text-ink-muted mb-1">
                    <span className="font-medium text-warning">{item.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.subtitle}</span>
                  </div>
                  <p className="text-[15px] font-medium text-ink leading-snug">
                    {item.title}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[14px] font-medium text-pine shrink-0 whitespace-nowrap">
                  {item.actionLabel}
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        )}
      </SectionBlock>

      {/* Quick Entry Strip */}
      <section aria-label="常用入口">
        <h2 className="text-[16px] font-semibold text-ink mb-3">常用入口</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '查公示', desc: '看正式红头公告', icon: FileText, onClick: () => onNavigate('notices') },
            { label: '参与征询', desc: `${todos.consultations} 项进行中`, icon: MessageSquareText, onClick: () => onNavigate('consultations') },
            { label: '看动态', desc: '工程进展与图文', icon: Newspaper, onClick: () => onNavigate('feed') },
            { label: '绑定房屋', desc: '管理我的房产', icon: Home, onClick: onStartBindHouse },
          ].map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.label}
                type="button"
                onClick={entry.onClick}
                className="flex flex-col items-start gap-2 p-4 bg-surface border border-border rounded-xl hover:border-pine-border hover:bg-pine-soft/30 transition-colors text-left cursor-pointer min-h-[104px]"
              >
                <div className="w-9 h-9 rounded-lg bg-pine-soft text-pine flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-ink">{entry.label}</p>
                  <p className="text-[13px] text-ink-muted mt-0.5">{entry.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Public Notices */}
      <SectionBlock
        title="最近公示"
        subtitle="业委会正式盖章发布的公告与决议"
        action={
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="text-[14px] text-pine font-medium inline-flex items-center gap-1 hover:underline cursor-pointer whitespace-nowrap"
          >
            全部公示
            <ArrowRight className="w-4 h-4" />
          </button>
        }
        padded={false}
      >
        {recentNotices.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="暂无已发布公示"
              description="业委会正式发布公告或公共收益公示后会在这里展示。"
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentNotices.slice(0, 4).map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onNavigate('notices', doc.id)}
                className="w-full px-5 py-4 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-canvas transition-colors cursor-pointer min-h-[68px]"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-ink leading-snug">{doc.title}</p>
                  <p className="text-[13px] text-ink-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <span>{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{doc.docNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{doc.publishedAt || doc.updatedAt}</span>
                  </p>
                </div>
                <StatusMark label="已公示" tone="success" className="shrink-0 mt-0.5 sm:mt-0" />
              </button>
            ))}
          </div>
        )}
      </SectionBlock>
    </div>
  );
}

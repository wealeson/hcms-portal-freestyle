import React from 'react';
import {
  CalendarClock,
  ChevronRight,
  FileSignature,
  MessageSquareText,
  Stamp,
  Wallet,
} from 'lucide-react';
import type { Community, Meeting, NavSection, OfficialDoc, UserProfile } from '../../types';
import type { TodoCounts } from '../../lib/governance';
import { PageHeader, SectionBlock, StatusMark } from '../ui/Primitives';

export function CommitteeOverview({
  community,
  user,
  todos,
  meetings,
  docs,
  onNavigate,
}: {
  community: Community;
  user: UserProfile;
  todos: TodoCounts;
  meetings: Meeting[];
  docs: OfficialDoc[];
  onNavigate: (sec: NavSection, targetId?: string) => void;
}) {
  const categories: Array<{
    key: NavSection;
    title: string;
    desc: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'docs', title: '发文', desc: '起草会签与直盖', count: todos.docs, icon: FileSignature },
    { key: 'issues', title: '议题', desc: '征询汇总与转发文', count: todos.issues, icon: MessageSquareText },
    { key: 'meetings', title: '会议', desc: '议程签到与纪要', count: todos.meetings, icon: CalendarClock },
    { key: 'seals', title: '用章', desc: '合同证明单独用章', count: todos.seals, icon: Stamp },
    { key: 'funds', title: '公共收益', desc: '账目审批与公示', count: todos.funds, icon: Wallet },
  ];

  const recentMeetings = meetings.filter((m) => m.communityId === community.id).slice(0, 3);
  const publishedDocs = docs
    .filter((d) => d.communityId === community.id && d.status === 'published')
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`委员办事总览`}
        subtitle={`${community.name} · ${user.name}（${user.title}）· 共 ${todos.committeeTotal} 项待办`}
      />

      {/* Five-category Summary Grid */}
      <section aria-label="五类待办汇总">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            const isLastMobileFull = idx === categories.length - 1;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => onNavigate(cat.key)}
                className={`p-3.5 sm:p-4 bg-surface border border-border rounded-xl hover:border-pine-border hover:bg-pine-soft/25 transition-colors text-left flex flex-col justify-between min-h-[96px] lg:min-h-[122px] cursor-pointer ${
                  isLastMobileFull ? 'col-span-2 lg:col-span-1 flex-row items-center lg:flex-col lg:items-stretch' : ''
                }`}
              >
                <div className={`flex items-center justify-between ${isLastMobileFull ? 'gap-3 lg:w-full' : 'w-full'}`}>
                  <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-lg bg-pine-soft text-pine flex items-center justify-center shrink-0">
                    <Icon className="w-[17px] h-[17px] lg:w-[18px] lg:h-[18px]" aria-hidden="true" />
                  </div>
                  <span
                    className={`font-mono text-[24px] lg:text-[26px] font-semibold tabular-nums leading-none ${
                      cat.count > 0 ? 'text-ink' : 'text-ink-muted'
                    } ${isLastMobileFull ? 'hidden lg:inline' : ''}`}
                  >
                    {cat.count}
                  </span>
                </div>
                <div className={`${isLastMobileFull ? 'flex-1 lg:flex-none lg:mt-4' : 'mt-3 lg:mt-4'}`}>
                  <p className="text-[15px] font-semibold text-ink">{cat.title}</p>
                  <p className="text-[12px] text-ink-muted mt-0.5 whitespace-nowrap truncate">{cat.desc}</p>
                </div>
                {isLastMobileFull ? (
                  <span
                    className={`lg:hidden font-mono text-[24px] font-semibold tabular-nums leading-none shrink-0 ${
                      cat.count > 0 ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {cat.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Actionable queue */}
        <SectionBlock
          className="lg:col-span-3"
          title="待我办理事项"
          subtitle="点击直接跳转到对应模块并打开该事项"
          padded={false}
        >
          {todos.committeeItems.length === 0 ? (
            <p className="p-6 text-[14px] text-ink-muted text-center">
              五类待办均已处理完毕，辛苦了！
            </p>
          ) : (
            <div className="divide-y divide-border">
              {todos.committeeItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.targetSection, item.targetId)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas transition-colors text-left cursor-pointer min-h-[64px]"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] text-ink-muted flex items-center gap-1.5 mb-0.5 min-w-0">
                      <span className="font-medium text-pine whitespace-nowrap shrink-0">{item.label}</span>
                      <span aria-hidden="true" className="shrink-0">·</span>
                      <span className="truncate">{item.subtitle}</span>
                    </p>
                    <p className="text-[15px] font-medium text-ink truncate">{item.title}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-pine shrink-0 whitespace-nowrap">
                    {item.actionLabel}
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </SectionBlock>

        {/* Side summary */}
        <div className="lg:col-span-2 space-y-5">
          <SectionBlock title="近期会议" padded={false}>
            {recentMeetings.length === 0 ? (
              <p className="p-5 text-[14px] text-ink-muted">暂无会议安排。</p>
            ) : (
              <div className="divide-y divide-border">
                {recentMeetings.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onNavigate('meetings', m.id)}
                    className="w-full px-5 py-3.5 text-left hover:bg-canvas cursor-pointer"
                  >
                    <p className="text-[14px] font-medium text-ink line-clamp-1">{m.title}</p>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[12px] text-ink-muted tabular-nums">
                        {m.date} {m.timeRange}
                      </span>
                      <StatusMark
                        label={m.status === 'ongoing' ? '进行中' : m.status === 'upcoming' ? '待召开' : '已结束'}
                        tone={m.status === 'ongoing' ? 'warning' : m.status === 'upcoming' ? 'info' : 'neutral'}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SectionBlock>

          <SectionBlock title="最近已发布公示" padded={false}>
            {publishedDocs.length === 0 ? (
              <p className="p-5 text-[14px] text-ink-muted">暂无已发布公示。</p>
            ) : (
              <div className="divide-y divide-border">
                {publishedDocs.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate('docs', d.id)}
                    className="w-full px-5 py-3.5 text-left hover:bg-canvas cursor-pointer"
                  >
                    <p className="text-[14px] font-medium text-ink line-clamp-1">{d.title}</p>
                    <p className="text-[12px] text-ink-muted mt-1 tabular-nums">
                      {d.docNumber} · {d.publishedAt || d.updatedAt}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </SectionBlock>
        </div>
      </div>
    </div>
  );
}

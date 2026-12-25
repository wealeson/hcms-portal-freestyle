import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarClock, CheckCircle2, MapPin, Plus } from 'lucide-react';
import type { Community, Meeting, UserProfile } from '../../types';
import { todayDateString } from '../../lib/governance';
import {
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

export function MeetingsView({
  community,
  user,
  meetings,
  initialSelectedId,
  onClearInitial,
  onSaveMeeting,
  onToast,
}: {
  community: Community;
  user: UserProfile;
  meetings: Meeting[];
  initialSelectedId?: string | null;
  onClearInitial?: () => void;
  onSaveMeeting: (m: Meeting) => void;
  onToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'ongoing' | 'completed'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [minutesDraft, setMinutesDraft] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2027-01-06');
  const [newLoc, setNewLoc] = useState('业委会办公室');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      onClearInitial?.();
    }
  }, [initialSelectedId, onClearInitial]);

  const scoped = useMemo(
    () => meetings.filter((m) => m.communityId === community.id),
    [meetings, community.id],
  );
  const visible = filter === 'all' ? scoped : scoped.filter((m) => m.status === filter);
  const selected = scoped.find((m) => m.id === selectedId) || null;

  useEffect(() => {
    if (selected) setMinutesDraft(selected.minutes || '');
  }, [selected]);

  const handleCreate = () => {
    if (!newTitle.trim()) {
      onToast('请填写会议主题');
      return;
    }
    const m: Meeting = {
      id: `meet-${Date.now()}`,
      communityId: community.id,
      title: newTitle.trim(),
      date: newDate,
      timeRange: '19:30–21:00',
      location: newLoc.trim() || '业委会办公室',
      host: user.name,
      status: 'upcoming',
      agenda: [
        { id: `ag-${Date.now()}`, order: 1, title: '通报近期重点事项进展', presenter: user.name, durationMin: 20 },
      ],
      attendees: [
        { name: '李明华', title: '主任', rsvp: 'going', checkedIn: false },
        { name: '陈志强', title: '副主任', rsvp: 'pending', checkedIn: false },
        { name: '周慧兰', title: '委员', rsvp: 'pending', checkedIn: false },
      ],
    };
    onSaveMeeting(m);
    setCreating(false);
    setNewTitle('');
    setSelectedId(m.id);
    onToast('已创建会议通知');
  };

  if (selected) {
    const myAttendee = selected.attendees.find((a) => a.name === user.name);
    const checkedInCount = selected.attendees.filter((a) => a.checkedIn).length;

    const updateMyRsvp = (rsvp: 'going' | 'absent') => {
      const updated = myAttendee
        ? selected.attendees.map((a) => (a.name === user.name ? { ...a, rsvp } : a))
        : [...selected.attendees, { name: user.name, title: user.title, rsvp, checkedIn: false }];
      onSaveMeeting({ ...selected, attendees: updated });
      onToast(rsvp === 'going' ? '已确认准时参会' : '已标记请假');
    };

    const handleCheckIn = () => {
      const updated = myAttendee
        ? selected.attendees.map((a) =>
            a.name === user.name ? { ...a, rsvp: 'going' as const, checkedIn: true, checkedInAt: '刚刚' } : a,
          )
        : [...selected.attendees, { name: user.name, title: user.title, rsvp: 'going' as const, checkedIn: true, checkedInAt: '刚刚' }];
      onSaveMeeting({ ...selected, attendees: updated });
      onToast('签到成功');
    };

    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => setSelectedId(null)}>
          <ArrowLeft className="w-4 h-4" />
          返回会议列表
        </Button>

        <SectionBlock>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-semibold text-ink">{selected.title}</h1>
              <p className="text-[14px] text-ink-secondary mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <CalendarClock className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  {selected.date} {selected.timeRange}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  {selected.location}
                </span>
                <span>主持人：{selected.host}</span>
              </p>
            </div>
            <StatusMark
              label={selected.status === 'ongoing' ? '进行中' : selected.status === 'upcoming' ? '待召开' : '已结束'}
              tone={selected.status === 'ongoing' ? 'warning' : selected.status === 'upcoming' ? 'info' : 'neutral'}
            />
          </div>

          <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center gap-2.5">
            {selected.status === 'upcoming' ? (
              <>
                <Button
                  size="sm"
                  variant={myAttendee?.rsvp === 'going' ? 'primary' : 'secondary'}
                  onClick={() => updateMyRsvp('going')}
                >
                  确认参会
                </Button>
                <Button
                  size="sm"
                  variant={myAttendee?.rsvp === 'absent' ? 'danger' : 'secondary'}
                  onClick={() => updateMyRsvp('absent')}
                >
                  请假
                </Button>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() => {
                    onSaveMeeting({ ...selected, status: 'ongoing' });
                    onToast('会议已开始，可进行现场签到');
                  }}
                >
                  开始会议
                </Button>
              </>
            ) : null}

            {selected.status === 'ongoing' ? (
              <>
                {myAttendee?.checkedIn ? (
                  <StatusMark label={`我已签到（${myAttendee.checkedInAt || '已到'}）`} tone="success" />
                ) : (
                  <Button size="sm" onClick={handleCheckIn}>
                    <CheckCircle2 className="w-4 h-4" />
                    立即签到
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    onSaveMeeting({ ...selected, status: 'completed' });
                    onToast('会议已结束，请及时补录会议纪要');
                  }}
                >
                  结束会议
                </Button>
              </>
            ) : null}
          </div>
        </SectionBlock>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <SectionBlock className="lg:col-span-2" title={`会议议程（${selected.agenda.length} 项）`} padded={false}>
            <ol className="divide-y divide-border">
              {selected.agenda.map((ag) => (
                <li key={ag.id} className="px-5 py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-[13px] font-semibold text-pine tabular-nums mt-0.5">
                      0{ag.order}
                    </span>
                    <div>
                      <p className="text-[15px] font-medium text-ink">{ag.title}</p>
                      <p className="text-[13px] text-ink-muted mt-0.5">汇报：{ag.presenter}</p>
                    </div>
                  </div>
                  <span className="text-[13px] text-ink-muted tabular-nums shrink-0">{ag.durationMin} 分钟</span>
                </li>
              ))}
            </ol>
          </SectionBlock>

          <SectionBlock
            title="参会与签到"
            subtitle={`已签到 ${checkedInCount} / ${selected.attendees.length} 人`}
            padded={false}
          >
            <div className="divide-y divide-border">
              {selected.attendees.map((a) => (
                <div key={a.name} className="px-5 py-3 flex items-center justify-between text-[14px]">
                  <div>
                    <p className="font-medium text-ink">{a.name}</p>
                    <p className="text-[12px] text-ink-muted">{a.title}</p>
                  </div>
                  {a.checkedIn ? (
                    <StatusMark label="已签到" tone="success" />
                  ) : a.rsvp === 'going' ? (
                    <StatusMark label="确认参会" tone="pine" />
                  ) : a.rsvp === 'absent' ? (
                    <StatusMark label="请假" tone="danger" />
                  ) : (
                    <StatusMark label="待确认" tone="warning" />
                  )}
                </div>
              ))}
            </div>
          </SectionBlock>
        </div>

        <SectionBlock
          title="会议纪要"
          subtitle={selected.minutesSavedAt ? `上次保存：${selected.minutesSavedAt}` : '记录决议要点与后续责任分工'}
        >
          <div className="space-y-3">
            <textarea
              rows={5}
              value={minutesDraft}
              onChange={(e) => setMinutesDraft(e.target.value)}
              placeholder="在此输入本次会议核心讨论结果、表决结论及下一步执行人…"
              className="w-full px-3.5 py-3 border border-border-strong rounded-lg text-[14px] leading-relaxed bg-surface focus:border-pine outline-none"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  onSaveMeeting({
                    ...selected,
                    minutes: minutesDraft.trim(),
                    minutesSavedAt: `${todayDateString()} 刚刚`,
                  });
                  onToast('会议纪要已保存归档');
                }}
              >
                保存会议纪要
              </Button>
            </div>
          </div>
        </SectionBlock>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="会议管理"
        subtitle="查看议程、确认参会、现场签到与归档会议纪要"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4" />
            发起会议
          </Button>
        }
      />

      <SegmentedTabs
        value={filter}
        onChange={setFilter}
        items={[
          { value: 'all', label: '全部', count: scoped.length },
          { value: 'upcoming', label: '待召开', count: scoped.filter((m) => m.status === 'upcoming').length },
          { value: 'ongoing', label: '进行中', count: scoped.filter((m) => m.status === 'ongoing').length },
          { value: 'completed', label: '已结束', count: scoped.filter((m) => m.status === 'completed').length },
        ]}
      />

      {visible.length === 0 ? (
        <EmptyState
          title="暂无匹配的会议"
          description="点击“发起会议”通知全体委员并安排议程。"
        />
      ) : (
        <SectionBlock padded={false}>
          <div className="divide-y divide-border">
            {visible.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className="w-full px-5 py-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">{m.title}</p>
                  <p className="text-[13px] text-ink-muted mt-1 flex flex-wrap items-center gap-x-2">
                    <span className="tabular-nums">{m.date} {m.timeRange}</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.location}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{m.agenda.length} 项议程</span>
                  </p>
                </div>
                <StatusMark
                  label={m.status === 'ongoing' ? '进行中' : m.status === 'upcoming' ? '待召开' : '已结束'}
                  tone={m.status === 'ongoing' ? 'warning' : m.status === 'upcoming' ? 'info' : 'neutral'}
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
        title="发起新会议"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>取消</Button>
            <Button onClick={handleCreate}>发布会议通知</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-meet-title">
              会议主题
            </label>
            <input
              id="new-meet-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="例如：2027 年一月业委会例会"
              className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-meet-date">
                日期
              </label>
              <input
                id="new-meet-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="new-meet-loc">
                地点
              </label>
              <input
                id="new-meet-loc"
                type="text"
                value={newLoc}
                onChange={(e) => setNewLoc(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px]"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

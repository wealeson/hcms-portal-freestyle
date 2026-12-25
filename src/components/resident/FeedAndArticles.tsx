import React, { useMemo, useState } from 'react';
import { ArrowLeft, Eye, FilePenLine, Plus, Trash2 } from 'lucide-react';
import type { Article, UserProfile } from '../../types';
import { IMG_COURTYARD, IMG_ELEVATOR, IMG_GARAGE, IMG_HERO } from '../../data/seedData';
import { todayDateString } from '../../lib/governance';
import {
  Button,
  EmptyState,
  PageHeader,
  SafeImage,
  SearchInput,
  SectionBlock,
  SegmentedTabs,
  StatusMark,
} from '../ui/Primitives';

const COVER_PRESETS = [
  { label: '中庭花园', url: IMG_HERO },
  { label: '电梯厅', url: IMG_ELEVATOR },
  { label: '口袋公园', url: IMG_COURTYARD },
  { label: '地下车库', url: IMG_GARAGE },
];

export function FeedAndArticles({
  communityId,
  user,
  articles,
  onSaveArticle,
  onDeleteArticle,
  onToast,
}: {
  communityId: string;
  user: UserProfile;
  articles: Article[];
  onSaveArticle: (article: Article) => void;
  onDeleteArticle: (id: string) => void;
  onToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Article> | null>(null);

  const canWrite = user.canPublishArticle || user.role === 'committee';

  const scoped = useMemo(
    () => articles.filter((a) => a.communityId === communityId),
    [articles, communityId],
  );

  const visibleList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((a) => {
      if (tab === 'mine') {
        if (!a.isMyArticle && a.author !== user.name) return false;
      } else {
        if (a.status !== 'published') return false;
      }
      if (!q) return true;
      return `${a.title} ${a.summary} ${a.category} ${a.author}`.toLowerCase().includes(q);
    });
  }, [scoped, tab, query, user.name]);

  const selectedArticle = scoped.find((a) => a.id === selectedId) || null;

  const openEditor = (existing?: Article) => {
    if (existing) {
      setEditing({ ...existing });
    } else {
      setEditing({
        id: `art-${Date.now()}`,
        communityId,
        title: '',
        category: '工程进展',
        summary: '',
        content: '',
        coverUrl: IMG_COURTYARD,
        author: user.name,
        authorRole: user.title,
        date: todayDateString(),
        status: 'draft',
        isMyArticle: true,
        views: 0,
      });
    }
    setSelectedId(null);
  };

  const handleSave = (status: 'draft' | 'published') => {
    if (!editing) return;
    if (!editing.title?.trim()) {
      onToast('请先填写文章标题');
      return;
    }
    if (!editing.content?.trim()) {
      onToast('请先填写正文内容');
      return;
    }
    const next: Article = {
      id: editing.id || `art-${Date.now()}`,
      communityId,
      title: editing.title.trim(),
      category: editing.category || '社区生活',
      summary: (editing.summary?.trim() || editing.content.trim().slice(0, 68)),
      content: editing.content.trim(),
      coverUrl: editing.coverUrl || IMG_HERO,
      author: editing.author || user.name,
      authorRole: editing.authorRole || user.title,
      date: todayDateString(),
      status,
      isMyArticle: true,
      views: editing.views || 0,
    };
    onSaveArticle(next);
    setEditing(null);
    setTab(status === 'draft' ? 'mine' : 'all');
    onToast(status === 'draft' ? '已存为草稿，可在「我的文章」中继续编辑' : '文章已发布到小区动态');
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={articles.some((a) => a.id === editing.id) ? '编辑文章' : '写文章'}
          subtitle="图文并茂记录工程进展、政策解读与邻里生活"
          action={
            <Button variant="secondary" onClick={() => setEditing(null)}>
              <ArrowLeft className="w-4 h-4" />
              返回列表
            </Button>
          }
        />

        <SectionBlock className="space-y-5">
          <div>
            <p className="text-[14px] font-medium text-ink mb-2">选择图片封面</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COVER_PRESETS.map((preset) => {
                const chosen = editing.coverUrl === preset.url;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setEditing((prev) => ({ ...prev, coverUrl: preset.url }))}
                    className={`group rounded-lg overflow-hidden border-2 transition-colors cursor-pointer text-left ${
                      chosen ? 'border-pine' : 'border-transparent hover:border-border-strong'
                    }`}
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-surface-muted">
                      <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </div>
                    <p className={`text-[12px] py-1.5 px-2 bg-surface ${chosen ? 'text-pine font-semibold' : 'text-ink-muted'}`}>
                      {preset.label}{chosen ? '（已选）' : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="art-title">
                文章标题
              </label>
              <input
                id="art-title"
                type="text"
                value={editing.title || ''}
                onChange={(e) => setEditing((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="用一句大白话说清楚主题…"
                className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[15px] bg-surface focus:border-pine outline-none"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="art-cat">
                栏目分类
              </label>
              <select
                id="art-cat"
                value={editing.category || '工程进展'}
                onChange={(e) => setEditing((prev) => ({ ...prev, category: e.target.value as Article['category'] }))}
                className="w-full px-3 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px] bg-surface focus:border-pine outline-none"
              >
                <option value="工程进展">工程进展</option>
                <option value="社区生活">社区生活</option>
                <option value="政策解读">政策解读</option>
                <option value="工作简报">工作简报</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="art-summary">
              导语摘要（选填）
            </label>
            <input
              id="art-summary"
              type="text"
              value={editing.summary || ''}
              onChange={(e) => setEditing((prev) => ({ ...prev, summary: e.target.value }))}
              placeholder="展示在列表中的 1-2 句话简介"
              className="w-full px-3.5 py-2.5 min-h-[44px] border border-border-strong rounded-lg text-[14px] bg-surface focus:border-pine outline-none"
            />
          </div>

          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="art-content">
              正文内容
            </label>
            <textarea
              id="art-content"
              rows={9}
              value={editing.content || ''}
              onChange={(e) => setEditing((prev) => ({ ...prev, content: e.target.value }))}
              placeholder="请用清晰通俗的文字写下具体进展、安排或说明…"
              className="w-full px-3.5 py-3 border border-border-strong rounded-lg text-[15px] leading-relaxed bg-surface focus:border-pine outline-none resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => handleSave('draft')}>
              存草稿
            </Button>
            <Button onClick={() => handleSave('published')}>
              发布文章
            </Button>
          </div>
        </SectionBlock>
      </div>
    );
  }

  if (selectedArticle) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setSelectedId(null)}>
            <ArrowLeft className="w-4 h-4" />
            返回动态
          </Button>
          {canWrite && (selectedArticle.isMyArticle || selectedArticle.author === user.name) ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => openEditor(selectedArticle)}>
                <FilePenLine className="w-4 h-4" />
                编辑
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onDeleteArticle(selectedArticle.id);
                  setSelectedId(null);
                  onToast('文章已删除');
                }}
              >
                <Trash2 className="w-4 h-4" />
                删除
              </Button>
            </div>
          ) : null}
        </div>

        <article className="bg-surface border border-border rounded-xl overflow-hidden max-w-3xl">
          <div className="aspect-[16/9] bg-surface-muted overflow-hidden">
            <SafeImage
              src={selectedArticle.coverUrl}
              alt={selectedArticle.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-9">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted mb-3">
              <span className="text-pine font-medium">{selectedArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedArticle.author}（{selectedArticle.authorRole}）</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedArticle.date}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                {selectedArticle.views} 阅读
              </span>
            </div>
            <h1 className="text-[22px] sm:text-[26px] font-semibold text-ink leading-snug mb-5">
              {selectedArticle.title}
            </h1>
            <div className="text-[16px] leading-[1.85] text-ink-secondary whitespace-pre-line">
              {selectedArticle.content}
            </div>
          </div>
        </article>
      </div>
    );
  }

  const myCount = scoped.filter((a) => a.isMyArticle || a.author === user.name).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="动态与文章"
        subtitle="了解小区工程进展、改造实拍与日常治理说明"
        action={
          canWrite ? (
            <Button onClick={() => openEditor()}>
              <Plus className="w-4 h-4" />
              写文章
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'all', label: '小区动态', count: scoped.filter((a) => a.status === 'published').length },
            ...(canWrite ? [{ value: 'mine' as const, label: '我的文章', count: myCount }] : []),
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="搜索文章标题或作者…" />
      </div>

      {visibleList.length === 0 ? (
        <EmptyState
          title={tab === 'mine' ? '还没有撰写过文章' : '没有找到匹配的动态'}
          description={tab === 'mine' ? '点击上方“写文章”即可编写图文动态或保存草稿。' : '换个关键词试试，或等待业委会发布新动态。'}
          actionLabel={tab === 'mine' && canWrite ? '写第一篇文章' : undefined}
          onAction={tab === 'mine' && canWrite ? () => openEditor() : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleList.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedId(article.id)}
              className="group bg-surface border border-border rounded-xl overflow-hidden text-left flex flex-col hover:border-border-strong transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] bg-surface-muted overflow-hidden">
                <SafeImage
                  src={article.coverUrl}
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-[12px] text-ink-muted mb-2">
                  <span>{article.category} · <span className="tabular-nums">{article.date}</span></span>
                  {article.status === 'draft' ? <StatusMark label="草稿" tone="info" /> : null}
                </div>
                <h2 className="text-[16px] font-semibold text-ink leading-snug line-clamp-2">
                  {article.title}
                </h2>
                <p className="text-[14px] text-ink-secondary mt-2 line-clamp-2 flex-1">
                  {article.summary}
                </p>
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[12px] text-ink-muted">
                  <span>{article.author}</span>
                  <span className="tabular-nums">{article.views} 阅读</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

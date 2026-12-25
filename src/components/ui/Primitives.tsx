import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  ImageOff,
  Search,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import type { AiMode, OfficialDoc } from '../../types';
import { AI_COSTS } from '../../lib/governance';

/* ── Button ─────────────────────────────────────────────── */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-pine text-white hover:bg-pine-hover',
    secondary: 'bg-surface text-ink border border-border-strong hover:bg-surface-muted',
    subtle: 'bg-pine-soft text-pine border border-pine-border hover:bg-[#dceae4]',
    ghost: 'bg-transparent text-ink-secondary hover:bg-surface-muted hover:text-ink',
    danger: 'bg-danger-soft text-danger border border-[#efc7c4] hover:bg-[#f6dcd9]',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'text-[13px] px-3 py-1.5 min-h-[36px] lg:min-h-[34px]',
    md: 'text-[14px] px-4 py-2 min-h-[44px] lg:min-h-[40px]',
    lg: 'text-[15px] px-5 py-2.5 min-h-[48px]',
  };
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  );
}

/* ── StatusMark (zero candy pill: crisp text + subtle icon/underline) ── */
export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'pine';

export function StatusMark({
  label,
  tone = 'neutral',
  className = '',
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  const tones: Record<StatusTone, string> = {
    neutral: 'text-ink-muted',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    info: 'text-info',
    pine: 'text-pine',
  };
  const Icon =
    tone === 'success' || tone === 'pine'
      ? CheckCircle2
      : tone === 'danger'
        ? AlertCircle
        : tone === 'warning'
          ? Clock
          : FileText;
  return (
    <span className={`inline-flex items-center gap-1 text-[13px] font-medium whitespace-nowrap ${tones[tone]} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/* ── PageHeader ─────────────────────────────────────────── */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-border mb-6">
      <div className="min-w-0">
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-ink leading-snug">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-[14px] text-ink-muted mt-1 leading-relaxed">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex items-center gap-2 shrink-0 flex-wrap">{action}</div> : null}
    </div>
  );
}

/* ── SectionBlock (single flat elevation) ───────────────── */
export function SectionBlock({
  title,
  subtitle,
  action,
  children,
  className = '',
  padded = true,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`bg-surface border border-border rounded-xl ${className}`}>
      {title || action ? (
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-border">
          <div className="min-w-0">
            {title ? <h2 className="text-[16px] font-semibold text-ink">{title}</h2> : null}
            {subtitle ? <p className="text-[13px] text-ink-muted mt-0.5">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

/* ── SegmentedTabs (interactive filter buttons) ─────────── */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: {
  items: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (val: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel || '筛选切换'}
      className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg overflow-x-auto max-w-full"
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`px-3 py-1.5 min-h-[38px] lg:min-h-[34px] text-[13px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {item.label}
            {typeof item.count === 'number' ? (
              <span className={`ml-1.5 tabular-nums ${active ? 'text-pine' : 'text-ink-muted'}`}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ── SearchInput ────────────────────────────────────────── */
export function SearchInput({
  value,
  onChange,
  placeholder = '搜索标题、内容或编号…',
  ariaLabel = '搜索',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full pl-9 pr-8 py-2 min-h-[44px] lg:min-h-[38px] bg-surface border border-border rounded-lg text-[14px] text-ink placeholder:text-ink-muted focus:border-pine outline-none transition-colors"
      />
      {value ? (
        <button
          type="button"
          aria-label="清空搜索"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}

/* ── EmptyState ─────────────────────────────────────────── */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-surface border border-border rounded-xl">
      <div className="w-11 h-11 rounded-full bg-surface-muted flex items-center justify-center text-ink-muted mb-3">
        <FileText className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="text-[14px] text-ink-muted mt-1 max-w-md">{description}</p>
      {actionLabel && onAction ? (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/* ── SafeImage (Zero-Broken-Image fallback) ─────────────── */
export function SafeImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-surface-muted text-ink-muted gap-1.5 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 opacity-60" aria-hidden="true" />
        <span className="text-[12px] px-3 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/* ── Modal / Responsive Bottom Sheet ────────────────────── */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-surface w-full ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        } max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-border overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border shrink-0">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
            {subtitle ? <p className="text-[13px] text-ink-muted mt-0.5">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="p-2 -mr-2 text-ink-muted hover:text-ink rounded-lg hover:bg-surface-muted min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer ? (
          <div className="px-5 py-3.5 border-t border-border bg-canvas flex items-center justify-end gap-2.5 shrink-0 flex-wrap">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ── Official Red-Header Preview (公文排版与模拟印章) ─────── */
export function RedHeaderPreview({
  doc,
  communityName,
  showSeal = false,
  customSealText,
}: {
  doc: Pick<OfficialDoc, 'docNumber' | 'title' | 'body' | 'issuer' | 'stampedAt' | 'publishedAt' | 'countersigns'>;
  communityName: string;
  showSeal?: boolean;
  customSealText?: string;
}) {
  const stamped = showSeal || Boolean(doc.stampedAt);
  const sealLabel = customSealText || `${communityName}业主委员会`;

  return (
    <div className="bg-[#fffefa] border border-[#e3dfd4] rounded-lg p-6 sm:p-10 font-serif text-ink relative overflow-hidden">
      <div className="text-center border-b-2 border-seal pb-4 mb-6">
        <p className="text-[20px] sm:text-[24px] font-bold text-seal tracking-wide">
          {doc.issuer || `${communityName}业主委员会文件`}
        </p>
        <p className="text-[13px] font-mono text-ink-muted mt-2 tabular-nums">
          {doc.docNumber}
        </p>
      </div>

      <h3 className="text-[19px] sm:text-[21px] font-semibold text-center leading-snug mb-6 text-ink">
        {doc.title}
      </h3>

      <div className="text-[15px] leading-[1.9] whitespace-pre-line text-ink-secondary min-h-[160px]">
        {doc.body}
      </div>

      <div className="mt-10 flex flex-col items-end relative pr-2">
        <p className="text-[15px] text-ink font-medium">{doc.issuer || `${communityName}业主委员会`}</p>
        <p className="text-[14px] text-ink-muted tabular-nums mt-1">
          {doc.publishedAt || doc.stampedAt || '（拟发日期）'}
        </p>
        {stamped ? (
          <div
            aria-label="已加盖业委会公章"
            className="mt-3 sm:mt-0 sm:absolute sm:right-2 sm:-top-8 w-28 h-28 pointer-events-none select-none opacity-85"
          >
            <svg viewBox="0 0 120 120" className="w-full h-full">
              <circle cx="60" cy="60" r="54" fill="none" stroke="#b42318" strokeWidth="3.5" />
              <circle cx="60" cy="60" r="47" fill="none" stroke="#b42318" strokeWidth="1" />
              <text x="60" y="69" textAnchor="middle" fill="#b42318" fontSize="22" fontWeight="700">
                ★
              </text>
              <text x="60" y="34" textAnchor="middle" fill="#b42318" fontSize="11" fontWeight="700">
                {sealLabel.slice(0, 6)}
              </text>
              <text x="60" y="96" textAnchor="middle" fill="#b42318" fontSize="11" fontWeight="700">
                业主委员会章
              </text>
            </svg>
          </div>
        ) : null}
      </div>

      {doc.countersigns && doc.countersigns.length > 0 ? (
        <div className="mt-8 pt-4 border-t border-border font-sans text-[13px] text-ink-muted flex flex-wrap gap-x-6 gap-y-1.5">
          <span>会签栏：</span>
          {doc.countersigns.map((c) => (
            <span key={c.memberName} className="tabular-nums">
              {c.memberName}（{c.signed ? `已签 ${c.signedAt || ''}` : '待签'}）
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ── AI Writing Assistant Panel (used by Docs & Issues) ─── */
interface AiAssistantProps {
  open: boolean;
  onClose: () => void;
  contextType: 'doc' | 'issue';
  currentText: string;
  aiMode: AiMode;
  credits: number;
  onConsumeCredits: (amount: number) => void;
  onApplyText: (newText: string) => void;
}

export function AiAssistantModal({
  open,
  onClose,
  contextType,
  currentText,
  aiMode,
  credits,
  onConsumeCredits,
  onApplyText,
}: AiAssistantProps) {
  const [requirement, setRequirement] = useState('');
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [previousText, setPreviousText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorReason, setErrorReason] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setErrorReason(null);
    }
  }, [open]);

  const unavailableMessage =
    aiMode === 'unavailable'
      ? 'AI 写作服务当前正在维护或未开启（演示场景），无法调用追问、起草与润色功能。您可以直接手动编辑正文。'
      : null;

  const canSpend = (cost: number): boolean => {
    if (unavailableMessage) {
      setErrorReason(unavailableMessage);
      return false;
    }
    if (aiMode === 'insufficient_credits' || credits < cost) {
      setErrorReason(`当前小区 AI 点数不足（本次需要 ${cost} 点，剩余 ${aiMode === 'insufficient_credits' ? 0 : credits} 点）。请联系系统管理员补充点数，或直接手动编辑。`);
      return false;
    }
    return true;
  };

  async function callAi(
    mode: 'followup' | 'draft' | 'polish' | 'rewrite',
    cost: number,
  ) {
    setErrorReason(null);
    if (!canSpend(cost)) return;
    if (mode === 'followup' && !requirement.trim()) {
      setErrorReason('请先用大白话写下您想表达的要求（例如：下周要检修水箱，停水半天，提醒居民提前储水）。');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          contextType,
          prompt: requirement,
          currentText,
          selectedText: selectedSnippet,
          answers,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorReason(data.reason || data.error || 'AI 服务暂时不可用，未扣除点数。');
        return;
      }

      onConsumeCredits(cost);
      if (mode === 'followup') {
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
      } else if (data.text) {
        if (mode === 'rewrite' && selectedSnippet && currentText.includes(selectedSnippet)) {
          setPreviewText(currentText.replace(selectedSnippet, data.text.trim()));
        } else {
          setPreviewText(data.text.trim());
        }
      }
    } catch {
      setErrorReason('网络连接异常，未能连接 AI 服务，未扣除您的点数。');
    } finally {
      setLoading(false);
    }
  }

  const effectiveCredits = aiMode === 'insufficient_credits' ? 0 : credits;

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={contextType === 'issue' ? 'AI 写作助手（议题）' : 'AI 写作助手（发文）'}
      subtitle={`写要求 → 追问缺项 → 起草 → 润色/改写 → 预览采用（当前可用 ${effectiveCredits} 点）`}
      footer={
        <div className="flex items-center justify-between w-full gap-2 flex-wrap">
          <div>
            {previousText !== null ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onApplyText(previousText);
                  setPreviousText(null);
                  setPreviewText('');
                }}
              >
                <Undo2 className="w-4 h-4" />
                撤销上次采用
              </Button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose}>
              关闭
            </Button>
            {previewText ? (
              <Button
                onClick={() => {
                  setPreviousText(currentText);
                  onApplyText(previewText);
                  setPreviewText('');
                  onClose();
                }}
              >
                采用此预览稿
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {unavailableMessage || errorReason ? (
          <div className="p-3.5 rounded-lg bg-warning-soft border border-[#e7d0a3] text-warning text-[14px] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium">暂时无法调用 AI 写作</p>
              <p className="text-[13px] mt-0.5 text-ink-secondary">{errorReason || unavailableMessage}</p>
            </div>
          </div>
        ) : null}

        <div>
          <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="ai-req-input">
            1. 写下您的需求（大白话就行）
          </label>
          <textarea
            id="ai-req-input"
            rows={3}
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
            placeholder={
              contextType === 'issue'
                ? '例如：想在北门附近增加无障碍坡道，方便推婴儿车和轮椅进出，预算约 1.5 万……'
                : '例如：通知 1 到 4 栋业主下周三清洗二次供水箱，上午停水 4 小时，提醒提前储水……'
            }
            className="w-full px-3.5 py-2.5 rounded-lg border border-border text-[14px] bg-surface focus:border-pine outline-none resize-y"
          />
          <div className="flex flex-wrap gap-2 mt-2.5">
            <Button
              variant="subtle"
              size="sm"
              disabled={loading}
              onClick={() => callAi('followup', AI_COSTS.followUp)}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loading ? '处理中…' : `AI 追问缺项（${AI_COSTS.followUp} 点）`}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={loading}
              onClick={() => callAi('draft', AI_COSTS.draft)}
            >
              {`直接起草（${AI_COSTS.draft} 点）`}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || !currentText.trim()}
              onClick={() => callAi('polish', AI_COSTS.polish)}
            >
              {`润色当前正文（${AI_COSTS.polish} 点）`}
            </Button>
          </div>
        </div>

        {questions.length > 0 ? (
          <div className="pt-4 border-t border-border space-y-3">
            <p className="text-[14px] font-medium text-ink">2. AI 追问了几个缺项，补齐后起草更准确</p>
            {questions.map((q) => (
              <div key={q}>
                <label className="block text-[13px] text-ink-secondary mb-1">{q}</label>
                <input
                  type="text"
                  value={answers[q] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q]: e.target.value }))}
                  placeholder="填写补充信息…"
                  className="w-full px-3 py-2 rounded-lg border border-border text-[14px] bg-surface focus:border-pine outline-none"
                />
              </div>
            ))}
            <Button
              size="sm"
              disabled={loading}
              onClick={() => callAi('draft', AI_COSTS.draft)}
            >
              {`根据补充起草正文（${AI_COSTS.draft} 点）`}
            </Button>
          </div>
        ) : null}

        <div className="pt-4 border-t border-border">
          <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="ai-snippet">
            选段改写（粘贴正文里的一段文字）
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="ai-snippet"
              type="text"
              value={selectedSnippet}
              onChange={(e) => setSelectedSnippet(e.target.value)}
              placeholder="粘贴想改写的那句话或段落…"
              className="flex-1 px-3 py-2 rounded-lg border border-border text-[14px] bg-surface focus:border-pine outline-none"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || !selectedSnippet.trim()}
              onClick={() => callAi('rewrite', AI_COSTS.rewrite)}
            >
              {`改写该段（${AI_COSTS.rewrite} 点）`}
            </Button>
          </div>
        </div>

        {previewText ? (
          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[14px] font-semibold text-pine">预览结果（确认后再点“采用此预览稿”）</p>
              <span className="text-[12px] text-ink-muted">未替换原稿</span>
            </div>
            <div className="p-4 bg-pine-soft/60 border border-pine-border rounded-lg text-[14px] leading-relaxed whitespace-pre-line text-ink">
              {previewText}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

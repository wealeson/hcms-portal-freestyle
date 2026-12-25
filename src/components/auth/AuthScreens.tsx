import React, { useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import type { Community, HouseBinding, UserRole } from '../../types';
import { validateCode, validateHouseForm, validatePhone, todayDateString } from '../../lib/governance';
import { IMG_HERO } from '../../data/seedData';
import { Button, Modal, SafeImage, StatusMark } from '../ui/Primitives';

/* ── Login Screen (手机号 + 验证码) ─────────────────────── */
export function LoginScreen({
  onLogin,
}: {
  onLogin: (phone: string, role: UserRole) => void;
}) {
  const [phone, setPhone] = useState('13910248836');
  const [code, setCode] = useState('');
  const [role, setRole] = useState<UserRole>('resident');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendCode = () => {
    const err = validatePhone(phone);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setCodeSent(true);
    setCode('668899');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pErr = validatePhone(phone);
    if (pErr) {
      setError(pErr);
      return;
    }
    const cErr = validateCode(code);
    if (cErr) {
      setError(cErr);
      return;
    }
    setError(null);
    onLogin(phone.trim(), role);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-20 max-w-xl mx-auto w-full">
        <div className="mb-8">
          <p className="font-serif text-[24px] font-bold text-ink tracking-tight">邻里公议</p>
          <p className="text-[14px] text-ink-muted mt-1">HCMS 住户门户 · 小区业委会治理系统</p>
        </div>

        <h1 className="text-[28px] font-semibold text-ink tracking-tight leading-snug mb-2">
          手机号登录
        </h1>
        <p className="text-[15px] text-ink-secondary mb-7">
          查看本小区公示、参与业主征询、办理房屋绑定或处理业委会事务。
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="login-role">
              演示登录身份
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-surface-muted rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setRole('resident');
                  setPhone('13910248836');
                }}
                className={`py-2.5 px-3 text-[14px] font-medium rounded-md transition-colors cursor-pointer ${
                  role === 'resident' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                普通住户（王秀芳）
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('committee');
                  setPhone('13805719204');
                }}
                className={`py-2.5 px-3 text-[14px] font-medium rounded-md transition-colors cursor-pointer ${
                  role === 'committee' ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                业委会委员（李明华）
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="login-phone">
              手机号
            </label>
            <input
              id="login-phone"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="请输入 11 位手机号"
              className="w-full px-3.5 py-3 min-h-[48px] bg-surface border border-border-strong rounded-lg text-[15px] text-ink tabular-nums focus:border-pine outline-none"
            />
          </div>

          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="login-code">
              短信验证码
            </label>
            <div className="flex gap-2">
              <input
                id="login-code"
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="请输入 6 位验证码"
                className="flex-1 px-3.5 py-3 min-h-[48px] bg-surface border border-border-strong rounded-lg text-[15px] text-ink tabular-nums focus:border-pine outline-none"
              />
              <Button variant="secondary" size="lg" onClick={handleSendCode}>
                {codeSent ? '已发送' : '获取验证码'}
              </Button>
            </div>
            {codeSent ? (
              <p className="text-[13px] text-pine mt-1.5">
                演示环境已自动填入验证码 <span className="font-mono tabular-nums font-medium">668899</span>，点击登录即可进入。
              </p>
            ) : (
              <p className="text-[13px] text-ink-muted mt-1.5">
                点击“获取验证码”即可体验演示登录流程。
              </p>
            )}
          </div>

          {error ? (
            <p className="text-[14px] text-danger" role="alert">
              {error}
            </p>
          ) : null}

          <div className="pt-2">
            <Button type="submit" size="lg" fullWidth>
              登录门户
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-border text-[13px] text-ink-muted leading-relaxed">
          本系统为演示版本，使用虚构样本小区与事项数据，无需真实短信费用。
        </div>
      </div>

      <div className="hidden lg:block lg:flex-1 relative bg-surface-muted overflow-hidden min-h-[640px]">
        <SafeImage
          src={IMG_HERO}
          alt="松柏苑小区中庭花园实景"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-12 text-white">
          <p className="font-serif text-[26px] font-semibold leading-snug max-w-md">
            公示看得见，意见说得清，公共账目人人查。
          </p>
          <p className="text-[14px] text-white/85 mt-2">
            松柏苑小区 · 清溪嘉园 示范社区
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── Community Switcher Modal ───────────────────────────── */
export function CommunitySwitcherModal({
  open,
  onClose,
  communities,
  currentCommunityId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  communities: Community[];
  currentCommunityId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="选择或切换小区"
      subtitle="切换后，公示、待办、会议与收益账目会同步切换为对应小区"
    >
      <div className="divide-y divide-border">
        {communities.map((c) => {
          const active = c.id === currentCommunityId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onSelect(c.id);
                onClose();
              }}
              className="w-full flex items-center justify-between gap-4 py-4 px-2 text-left hover:bg-canvas rounded-lg transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-pine-soft text-pine flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink">{c.name}</p>
                  <p className="text-[13px] text-ink-muted mt-0.5">
                    {c.district} · {c.address} · <span className="tabular-nums">{c.households}</span> 户
                  </p>
                  <p className="text-[12px] text-ink-muted mt-0.5">{c.committeeTerm}</p>
                </div>
              </div>
              <div className="shrink-0">
                {active ? <StatusMark label="当前" tone="pine" /> : <span className="text-[13px] text-ink-muted">切换</span>}
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

/* ── Agreement Update Confirmation Modal ────────────────── */
export function AgreementModal({
  open,
  onClose,
  community,
  acceptedVersion,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  community: Community;
  acceptedVersion: string;
  onConfirm: () => void;
}) {
  const [checked, setChecked] = useState(acceptedVersion === community.agreementVersion);
  const alreadyAccepted = acceptedVersion === community.agreementVersion;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`《住户服务协议》${community.agreementVersion} 版`}
      subtitle={`更新日期：${community.agreementUpdatedAt} · ${community.name}`}
      footer={
        alreadyAccepted ? (
          <Button onClick={onClose}>我知道了</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              暂不确认
            </Button>
            <Button
              disabled={!checked}
              onClick={() => {
                onConfirm();
                onClose();
              }}
            >
              同意并继续使用
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-pine text-[14px] font-medium">
          <FileCheck2 className="w-4 h-4" aria-hidden="true" />
          <span>本次主要更新内容</span>
        </div>
        <ul className="space-y-2.5 text-[14px] text-ink-secondary leading-relaxed list-disc pl-5">
          {community.agreementSummary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-[13px] text-ink-muted pt-3 border-t border-border leading-relaxed">
          我们承诺仅在小区治理与邻里通知范围内使用您的绑定信息，不会向任何无关第三方出售或共享。
        </p>

        {!alreadyAccepted ? (
          <label className="flex items-start gap-2.5 pt-2 cursor-pointer select-none min-h-[44px]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#1d5b4e]"
            />
            <span className="text-[14px] text-ink">
              我已阅读并同意《住户服务协议》{community.agreementVersion} 版更新内容
            </span>
          </label>
        ) : (
          <div className="flex items-center gap-2 text-success text-[14px]">
            <CheckCircle2 className="w-4 h-4" />
            <span>您已于近期确认过当前版本协议</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ── 4-Step House Binding Wizard Modal ──────────────────── */
export function HouseBindingWizard({
  open,
  onClose,
  community,
  defaultPhone,
  defaultName,
  onSubmitHouse,
}: {
  open: boolean;
  onClose: () => void;
  community: Community;
  defaultPhone: string;
  defaultName: string;
  onSubmitHouse: (house: Omit<HouseBinding, 'id'>) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [building, setBuilding] = useState(community.buildings[0] || '1栋');
  const [unit, setUnit] = useState('1单元');
  const [room, setRoom] = useState('601');
  const [ownerName, setOwnerName] = useState(defaultName);
  const [relation, setRelation] = useState<HouseBinding['relation']>('业主本人');
  const [phone, setPhone] = useState(defaultPhone);
  const [areaSqm, setAreaSqm] = useState('98');
  const [error, setError] = useState<string | null>(null);

  const resetAndClose = () => {
    setStep(1);
    setError(null);
    onClose();
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!building || !unit || !room.trim()) {
        setError('请选择完整的楼栋、单元并填写房号');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const err = validateHouseForm({ building, unit, room, ownerName, phone });
      if (err) {
        setError(err);
        return;
      }
      setStep(3);
    } else if (step === 3) {
      onSubmitHouse({
        communityId: community.id,
        building,
        unit,
        room: room.trim(),
        ownerName: ownerName.trim(),
        relation,
        phone: phone.trim(),
        areaSqm: Number(areaSqm) > 0 ? Number(areaSqm) : 95,
        status: 'pending',
        submittedAt: todayDateString(),
        reviewNote: '已提交至业委会与物业核验，预计 2 个工作日内完成',
      });
      setStep(4);
    }
  };

  const stepNames = ['选房号', '填信息', '提交审核', '审核状态'];

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="绑定房屋"
      subtitle={`${community.name} · 共 4 步，绑定后可参与业主意见征询`}
      footer={
        step === 4 ? (
          <Button onClick={resetAndClose}>返回我的房屋</Button>
        ) : (
          <div className="flex items-center justify-between w-full gap-2">
            <div>
              {step > 1 ? (
                <Button variant="ghost" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
                  上一步
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={resetAndClose}>
                取消
              </Button>
              <Button onClick={handleNext}>
                {step === 3 ? '确认提交审核' : '下一步'}
              </Button>
            </div>
          </div>
        )
      }
    >
      {/* Stepper */}
      <ol className="grid grid-cols-4 gap-2 mb-6 pb-4 border-b border-border text-[13px]">
        {stepNames.map((label, idx) => {
          const num = idx + 1;
          const active = num === step;
          const done = num < step;
          return (
            <li
              key={label}
              className={`flex items-center gap-1.5 ${
                active ? 'text-pine font-semibold' : done ? 'text-success' : 'text-ink-muted'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[12px] inline-flex items-center justify-center tabular-nums shrink-0 ${
                  active
                    ? 'bg-pine text-white'
                    : done
                      ? 'bg-success-soft text-success'
                      : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {num}
              </span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-building">
                楼栋
              </label>
              <select
                id="hb-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px]"
              >
                {community.buildings.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-unit">
                单元
              </label>
              <select
                id="hb-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px]"
              >
                {['1单元', '2单元', '3单元'].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-room">
              房号
            </label>
            <input
              id="hb-room"
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="例如：502"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px] tabular-nums"
            />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-owner">
                业主姓名
              </label>
              <input
                id="hb-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="请与房产证保持一致"
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-rel">
                与房屋关系
              </label>
              <select
                id="hb-rel"
                value={relation}
                onChange={(e) => setRelation(e.target.value as HouseBinding['relation'])}
                className="w-full px-3 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px]"
              >
                <option value="业主本人">业主本人</option>
                <option value="家人">家人</option>
                <option value="租户">租户</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-phone">
                联系电话
              </label>
              <input
                id="hb-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-ink mb-1.5" htmlFor="hb-area">
                建筑面积（㎡，选填）
              </label>
              <input
                id="hb-area"
                type="number"
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-surface border border-border-strong rounded-lg text-[14px] tabular-nums"
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <p className="text-[14px] text-ink-secondary">
            请核对以下房屋信息，确认无误后提交给业委会与物业核验：
          </p>
          <dl className="divide-y divide-border border-t border-b border-border text-[14px]">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">小区房号</dt>
              <dd className="font-medium text-ink tabular-nums">
                {community.name} {building}{unit}{room}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">业主姓名</dt>
              <dd className="font-medium text-ink">{ownerName}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">居住关系</dt>
              <dd className="font-medium text-ink">{relation}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">联系手机</dt>
              <dd className="font-medium text-ink tabular-nums">{phone}</dd>
            </div>
          </dl>
          <div className="flex items-start gap-2 text-[13px] text-ink-muted">
            <ShieldCheck className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
            <span>资料仅用于业主身份核验与重要事项通知，严格保密。</span>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="text-center py-6 space-y-3">
          <div className="w-12 h-12 rounded-full bg-warning-soft text-warning flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-[17px] font-semibold text-ink">已提交审核，请耐心等待</h3>
          <p className="text-[14px] text-ink-secondary max-w-sm mx-auto">
            {building}{unit}{room} 的绑定申请已进入审核列表，审核结果会通过「消息通知」第一时间告知您。
          </p>
          <div className="pt-2">
            <StatusMark label="审核中" tone="warning" />
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="text-[14px] text-danger mt-4" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeConsultationStats,
  computeFundSummary,
  computeTodos,
  computeVoteStats,
  filterByQueryAndStatus,
  getNextDocStatus,
  validateCode,
  validateHouseForm,
  validatePhone,
} from './governance';
import type { FundRecord } from '../types';

test('发文状态机：会签完毕直接进入待盖章，不走用章审批', () => {
  assert.equal(getNextDocStatus('draft', 'submit'), 'submitted');
  assert.equal(getNextDocStatus('submitted', 'finalize'), 'finalized');
  assert.equal(getNextDocStatus('finalized', 'start_vote'), 'voting');
  assert.equal(getNextDocStatus('voting', 'start_countersign'), 'countersigning');
  assert.equal(getNextDocStatus('countersigning', 'finish_countersign'), 'ready_to_seal');
  assert.equal(getNextDocStatus('ready_to_seal', 'seal'), 'sealed');
  assert.equal(getNextDocStatus('sealed', 'publish'), 'published');
  assert.equal(getNextDocStatus('published', 'submit'), null);
});

test('公共收益汇总计算准确且区分已公示与待审批', () => {
  const records: FundRecord[] = [
    {
      id: '1',
      communityId: 'c1',
      title: '电梯广告收入',
      type: 'income',
      category: '广告收益',
      amount: 12000.5,
      date: '2026-12-01',
      counterparty: '某传媒',
      summary: 'Q4',
      status: 'published',
      createdBy: '李明华',
    },
    {
      id: '2',
      communityId: 'c1',
      title: '停车位临停收入',
      type: 'income',
      category: '停车收益',
      amount: 8000,
      date: '2026-12-10',
      counterparty: '物业代收',
      summary: '12月',
      status: 'pending_approval',
      createdBy: '李明华',
    },
    {
      id: '3',
      communityId: 'c1',
      title: '路灯维修支出',
      type: 'expense',
      category: '公共维修',
      amount: 3200.25,
      date: '2026-12-12',
      counterparty: '华灯工程',
      summary: '西门路灯',
      status: 'published',
      createdBy: '李明华',
    },
  ];
  const summary = computeFundSummary(records);
  assert.equal(summary.totalIncome, 20000.5);
  assert.equal(summary.totalExpense, 3200.25);
  assert.equal(summary.netBalance, 16800.25);
  assert.equal(summary.publishedBalance, 8800.25);
  assert.equal(summary.pendingApprovalCount, 1);
});

test('全站待办汇总数字一致且随状态变化实时减少', () => {
  const baseState = {
    currentCommunityId: 'c1',
    currentUser: {
      id: 'u1',
      name: '李明华',
      phone: '13800138000',
      role: 'committee' as const,
      title: '业委会主任',
      canPublishArticle: true,
      agreementVersionAccepted: 'v2.1',
      largeTextMode: false,
      notifyInApp: true,
      notifySms: true,
    },
    communities: [
      {
        id: 'c1',
        name: '松柏苑小区',
        district: '西湖区',
        address: '文三路 88 号',
        households: 1280,
        committeeTerm: '第三届',
        buildings: ['1栋'],
        heroImage: '',
        agreementVersion: 'v2.1',
        agreementUpdatedAt: '2026-12-01',
        agreementSummary: [],
        aiCredits: 100,
      },
    ],
    houses: [
      {
        id: 'h1',
        communityId: 'c1',
        building: '1栋',
        unit: '1单元',
        room: '301',
        ownerName: '李明华',
        relation: '业主本人' as const,
        phone: '13800138000',
        areaSqm: 98,
        status: 'approved' as const,
        submittedAt: '2026-01-01',
      },
    ],
    docs: [
      {
        id: 'd1',
        communityId: 'c1',
        docNumber: '松业发〔2026〕1号',
        title: '测试发文',
        category: '通知' as const,
        summary: '',
        body: '',
        issuer: '',
        author: '李明华',
        status: 'ready_to_seal' as const,
        createdAt: '',
        updatedAt: '',
        versions: [],
        attachments: [],
        votes: [],
        countersigns: [],
      },
    ],
    issues: [],
    meetings: [],
    seals: [],
    funds: [],
    consultations: [
      {
        id: 'con1',
        communityId: 'c1',
        title: '是否增设座椅',
        summary: '',
        category: '设施改造' as const,
        deadline: '2026-12-31',
        status: 'open' as const,
        targetScope: '全体业主',
        totalHouseholds: 100,
        options: [
          { id: 'a', label: '赞成', count: 60 },
          { id: 'b', label: '反对', count: 20 },
        ],
        responses: [],
      },
    ],
    notifications: [
      {
        id: 'n1',
        communityId: 'c1',
        roleScope: 'all' as const,
        title: '新消息',
        body: '',
        createdAt: '',
        read: false,
        targetSection: 'notices' as const,
      },
    ],
  };

  const before = computeTodos(baseState);
  assert.equal(before.docs, 1);
  assert.equal(before.committeeTotal, 1);
  assert.equal(before.consultations, 1);
  assert.equal(before.residentTotal, 1);
  assert.equal(before.unreadNotifications, 1);

  const after = computeTodos({
    ...baseState,
    docs: [{ ...baseState.docs[0], status: 'published' }],
    consultations: [{ ...baseState.consultations[0], myChoiceId: 'a' }],
  });
  assert.equal(after.docs, 0);
  assert.equal(after.committeeTotal, 0);
  assert.equal(after.consultations, 0);
  assert.equal(after.residentTotal, 0);
});

test('征询统计与表决结果正确计算', () => {
  const cStats = computeConsultationStats({
    id: 'c',
    communityId: 'c1',
    title: '',
    summary: '',
    category: '设施改造',
    deadline: '',
    status: 'open',
    targetScope: '',
    totalHouseholds: 200,
    options: [
      { id: '1', label: '同意', count: 75 },
      { id: '2', label: '反对', count: 25 },
    ],
    responses: [],
  });
  assert.equal(cStats.totalResponses, 100);
  assert.equal(cStats.participationRate, 50);
  assert.equal(cStats.options[0].percent, 75);

  const vStats = computeVoteStats([
    { choice: 'agree' },
    { choice: 'agree' },
    { choice: 'oppose' },
  ]);
  assert.equal(vStats.agree, 2);
  assert.equal(vStats.passed, true);
});

test('表单校验与搜索筛选边界', () => {
  assert.equal(validatePhone('13800138000'), null);
  assert.ok(validatePhone('12345'));
  assert.equal(validateCode('668899'), null);
  assert.ok(validateCode('abc'));
  assert.equal(
    validateHouseForm({
      building: '2栋',
      unit: '1单元',
      room: '502',
      ownerName: '王秀芳',
      phone: '13912345678',
    }),
    null,
  );
  assert.ok(
    validateHouseForm({
      building: '',
      unit: '1单元',
      room: '502',
      ownerName: '王秀芳',
      phone: '13912345678',
    }),
  );

  const filtered = filterByQueryAndStatus(
    [
      { id: '1', title: '电梯维修公告', status: 'published' },
      { id: '2', title: '车库照明改造', status: 'draft' },
    ],
    '电梯',
    'published',
    (x) => x.title,
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, '1');
});

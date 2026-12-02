import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  IdCard,
  Megaphone,
  Printer,
  RotateCcw,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPKR, usePlatformStore } from '../../context/PlatformStoreContext';
import { PortalAccount, WeekDay } from '../../types';
import {
  DashboardWelcomeBanner,
  DonutOverviewCard,
  KpiStatCard,
  QuickActionsPanel,
  UpcomingEventsPanel,
} from './DashboardOverviewWidgets';
import {
  buildStaffIdCardItem,
  buildStudentIdCardItem,
  PrintableDocPayload,
  PrintableDocumentModal,
} from './PrintableDocumentModal';

const WEEK_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PERIODS = [1, 2, 3, 4, 5, 6];

/* ============================================================================
   1. PARENT PORTAL (Executive 12-Col Layout + Charts + Quick Actions)
   ============================================================================ */
export const ParentPortalView: React.FC<{
  account: PortalAccount;
  onToast: (msg: string) => void;
}> = ({ account, onToast }) => {
  const store = usePlatformStore();
  const schoolId = account.schoolId || 'sch-1';
  const branding = store.getSchoolBranding(schoolId);

  const children = useMemo(() => {
    const linked = account.linkedStudentIds || [];
    const matched = store.students.filter(
      (s) => s.schoolId === schoolId && linked.includes(s.id)
    );
    return matched.length > 0
      ? matched
      : store.students.filter((s) => s.schoolId === schoolId).slice(0, 2);
  }, [store.students, schoolId, account.linkedStudentIds]);

  const [selectedChildId, setSelectedChildId] = useState<string>(children[0]?.id || '');
  const [tab, setTab] = useState<'overview' | 'results' | 'fees' | 'timetable' | 'notices'>(
    'overview'
  );
  const [docModal, setDocModal] = useState<PrintableDocPayload | null>(null);

  const child = children.find((c) => c.id === selectedChildId) || children[0];

  const childExams = useMemo(
    () => store.exams.filter((e) => e.studentId === child?.id),
    [store.exams, child?.id]
  );
  const childFees = useMemo(
    () => store.fees.filter((f) => f.studentId === child?.id),
    [store.fees, child?.id]
  );
  const childTimetable = useMemo(
    () =>
      store.timetable.filter(
        (t) =>
          t.schoolId === schoolId &&
          t.className === child?.className &&
          t.section === child?.section
      ),
    [store.timetable, schoolId, child?.className, child?.section]
  );
  const notices = useMemo(
    () =>
      store.announcements.filter(
        (a) =>
          a.schoolId === schoolId &&
          (a.audience === 'Everyone' || a.audience === 'Parents & Students')
      ),
    [store.announcements, schoolId]
  );
  const examSchedules = useMemo(
    () =>
      store.examSchedules.filter((e) => {
        if (e.schoolId !== schoolId) return false;
        const lower = e.className.toLowerCase();
        return lower.includes('all') || (child ? lower.includes(child.className.toLowerCase()) : true);
      }),
    [store.examSchedules, schoolId, child]
  );

  if (!child) {
    return (
      <div className="rounded-2xl border border-[#E2E8F2] bg-white p-8 text-center">
        <p className="font-display text-lg font-bold text-[#12151C]">
          No Linked Children Found
        </p>
        <p className="mt-1 text-sm text-[#64748B]">
          Contact your school administrator to link student admission records to your parent
          account.
        </p>
      </div>
    );
  }

  const todayAttendance = store.attendance[child.id] || 'Present';
  const latestExam = childExams[0];
  const latestMarksEntries = latestExam
    ? (Object.entries(latestExam.marks) as [string, number][])
    : [];
  const latestPct = latestExam
    ? Math.round(
        (latestMarksEntries.reduce((a, [, b]) => a + b, 0) /
          (Math.max(1, latestMarksEntries.length) * 100)) *
          100
      )
    : null;
  const totalDue = childFees.reduce((s, f) => s + f.dueAmount, 0);

  const subjectChartData =
    latestMarksEntries.length > 0
      ? latestMarksEntries.map(([subject, score]) => ({
          subject: subject.slice(0, 6),
          score,
        }))
      : [
          { subject: 'Math', score: 88 },
          { subject: 'Eng', score: 84 },
          { subject: 'Sci', score: 91 },
          { subject: 'Comp', score: 94 },
          { subject: 'Urdu', score: 82 },
        ];

  const presentDays = Math.round((child.attendanceRate / 100) * 120);
  const absentDays = Math.max(1, Math.round(((100 - child.attendanceRate) / 100) * 90));
  const leaveDays = Math.max(0, 120 - presentDays - absentDays);

  const upcomingEvents = [
    ...examSchedules.slice(0, 2).map((ex) => {
      const dt = new Date(ex.startDate);
      return {
        id: ex.id,
        day: Number.isNaN(dt.getTime()) ? '18' : String(dt.getDate()).padStart(2, '0'),
        month: Number.isNaN(dt.getTime())
          ? 'Exam'
          : dt.toLocaleDateString('en-US', { month: 'short' }),
        title: ex.title,
        meta: `${child.className} · ${ex.startDate}`,
        category: 'Exam',
      };
    }),
    {
      id: 'parent-ptm',
      day: '22',
      month: 'Jun',
      title: 'Parent Teacher Conference',
      meta: '10:00 AM · Campus Hall',
      category: 'Meeting',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Area (9 Cols) */}
      <div className="space-y-5 xl:col-span-9 min-w-0">
        <DashboardWelcomeBanner
          userName={account.fullName}
          subtitle={`Tracking ${child.name} (${child.className} - ${child.section}) · Attendance, exams, tuition fees & circulars.`}
          brandTitle={branding.schoolName}
          brandTagline={branding.tagline || 'Parent Portal Workspace'}
          brandLogoText={branding.logoText}
          roleLabel="Parent Portal"
        />

        {/* Multi-Child Switcher + Portal Sub-Tabs Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {children.map((c) => {
              const active = c.id === child.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedChildId(c.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0077F5] bg-[#0077F5] text-white'
                      : 'border-[#D8E0EC] bg-white text-[#12151C] hover:border-[#0077F5]'
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>
                    {c.name} ({c.className}-{c.section})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E2E8F2] bg-white p-1">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'results', label: `Results (${childExams.length})` },
                { id: 'fees', label: `Fees (${childFees.length})` },
                { id: 'timetable', label: 'Timetable' },
                { id: 'notices', label: `Notices (${notices.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === t.id ? 'bg-[#12151C] text-white' : 'text-[#475569] hover:text-[#12151C]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <KpiStatCard
            label="Today's Attendance"
            value={todayAttendance}
            trendText={`${child.attendanceRate}%`}
            subtext="term average"
            tone="emerald"
            icon={CalendarCheck}
          />
          <KpiStatCard
            label="Latest Exam Score"
            value={latestPct !== null ? `${latestPct}%` : 'Pending'}
            trendText={latestExam ? 'Published' : 'Upcoming'}
            subtext={latestExam ? latestExam.examTitle : 'Awaiting marks'}
            tone="blue"
            icon={Award}
            onClick={() => setTab('results')}
          />
          <KpiStatCard
            label="Fee Standing"
            value={totalDue > 0 ? formatPKR(totalDue) : 'All Cleared'}
            trendText={totalDue > 0 ? 'Due' : 'Paid'}
            subtext={totalDue > 0 ? 'current balance' : 'no pending dues'}
            tone={totalDue > 0 ? 'amber' : 'emerald'}
            icon={CreditCard}
            onClick={() => setTab('fees')}
          />
          <KpiStatCard
            label="Admission ID"
            value={child.admissionNo}
            trendText={child.className}
            subtext={`Section ${child.section}`}
            tone="navy"
            icon={Users}
          />
        </div>

        {/* TAB: OVERVIEW WITH CHARTS + PROFILE */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#12151C]">
                      Subject-Wise Performance
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      {latestExam ? latestExam.examTitle : 'Latest Term Assessment'} (Out of 100)
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#0077F5]/10 px-2 py-0.5 text-[11px] font-bold text-[#0077F5] tabular-nums">
                    {latestPct !== null ? `${latestPct}% Avg` : '88% Avg'}
                  </span>
                </div>
                <div className="mt-3 h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                      <XAxis
                        dataKey="subject"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis domain={[0, 100]} hide />
                      <Tooltip
                        formatter={(val) => [`${Number(val ?? 0)} / 100`, 'Marks']}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #E2E8F2',
                          fontSize: 11,
                        }}
                      />
                      <Bar dataKey="score" fill="#0077F5" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <DonutOverviewCard
                title="Attendance Breakdown"
                subtitle={`${child.name} · Academic Term`}
                centerValue={`${child.attendanceRate}%`}
                centerLabel="Present"
                data={[
                  { name: 'Present Days', value: presentDays, color: '#16A34A' },
                  { name: 'Absent Days', value: absentDays, color: '#DC2626' },
                  { name: 'Approved Leave', value: leaveDays, color: '#D97706' },
                ]}
              />
            </div>

            <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#12151C]">
                  Student Academic Profile
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDocModal({
                      kind: 'id-card',
                      template: 'navy',
                      category: 'Student',
                      items: [buildStudentIdCardItem(child)],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E0EC] px-3 py-1.5 text-xs font-semibold text-[#12151C] hover:border-[#0077F5] hover:text-[#0077F5] cursor-pointer"
                >
                  <IdCard className="h-3.5 w-3.5" />
                  <span>Print ID Card</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[#64748B]">Full Name</p>
                  <p className="font-bold text-[#12151C]">{child.name}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Class & Section</p>
                  <p className="font-semibold text-[#12151C]">
                    {child.className} - {child.section}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Academic Session</p>
                  <p className="font-semibold text-[#12151C]">
                    {child.academicSession || branding.academicSession}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Admission Date</p>
                  <p className="font-semibold tabular-nums text-[#12151C]">
                    {child.admissionDate}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Emergency Contact</p>
                  <p className="font-semibold text-[#12151C]">
                    {child.emergencyPhone || child.phone}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Enrollment Status</p>
                  <p className="font-semibold text-[#16A34A]">{child.status || 'Active'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'results' && (
          <div className="space-y-4">
            {childExams.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F2] bg-white p-8 text-center text-sm text-[#64748B]">
                No examination results have been published for {child.name} yet.
              </div>
            ) : (
              childExams.map((ex) => {
                const marks = Object.entries(ex.marks) as [string, number][];
                const total = marks.reduce((s, [, v]) => s + v, 0);
                const pct = Math.round((total / (marks.length * 100)) * 100);
                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-[#E2E8F2] bg-white p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#12151C]">
                          {ex.examTitle} · {child.name}
                        </h3>
                        <p className="text-xs text-[#64748B] tabular-nums">
                          Total: {total} / {marks.length * 100} ({pct}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDocModal({
                            kind: 'report-card',
                            exam: ex,
                            student: child,
                            rank: 1,
                            totalInClass: 4,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0077F5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Download Report Card (PDF)</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {marks.map(([sub, score]) => (
                        <div
                          key={sub}
                          className="rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] p-3 text-center"
                        >
                          <p className="text-[11px] text-[#64748B]">{sub}</p>
                          <p className="mt-1 font-display text-lg font-bold text-[#12151C] tabular-nums">
                            {score}/100
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'fees' && (
          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F2] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5EAF2] bg-[#F6F8FC] text-xs text-[#475569]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Receipt / Voucher</th>
                  <th className="px-4 py-3 font-semibold">Billing Month</th>
                  <th className="px-4 py-3 text-right font-semibold">Total Fee</th>
                  <th className="px-4 py-3 text-right font-semibold">Paid</th>
                  <th className="px-4 py-3 text-right font-semibold">Balance</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {childFees.map((f) => (
                  <tr key={f.id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0077F5]">
                      {f.receiptNo}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-[#12151C]">{f.month}</td>
                    <td className="px-4 py-3.5 text-right text-xs tabular-nums">
                      {formatPKR(f.totalFee)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold tabular-nums text-[#16A34A]">
                      {formatPKR(f.paidAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold tabular-nums text-[#DC2626]">
                      {formatPKR(f.dueAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold">{f.status}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDocModal({
                            kind: f.status === 'Paid' ? 'fee-receipt' : 'fee-voucher',
                            fee: f,
                            student: child,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8E0EC] px-2.5 py-1.5 text-xs font-semibold text-[#12151C] hover:border-[#0077F5] hover:text-[#0077F5] cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>{f.status === 'Paid' ? 'Receipt' : 'Challan'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {childFees.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-xs text-[#64748B]">
                      No fee vouchers issued for {child.name} yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'timetable' && (
          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F2] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF2] bg-[#F6F8FC] text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Period</th>
                  {WEEK_DAYS.map((d) => (
                    <th key={d} className="px-3 py-3 font-semibold">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {PERIODS.map((p) => (
                  <React.Fragment key={p}>
                    <tr>
                      <td className="px-4 py-3 font-bold text-[#12151C] whitespace-nowrap">
                        Period {p}
                      </td>
                      {WEEK_DAYS.map((d) => {
                        const slot = childTimetable.find((s) => s.day === d && s.period === p);
                        return (
                          <td key={d} className="px-3 py-3 align-top">
                            {slot ? (
                              <div className="rounded-lg border border-[#E2E8F2] bg-[#F6F8FC] p-2">
                                <p className="font-bold text-[#12151C]">{slot.subject}</p>
                                <p className="text-[10px] text-[#64748B]">{slot.teacherName}</p>
                              </div>
                            ) : (
                              <span className="text-[#CBD5E1]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    {p === 3 && (
                      <tr className="bg-[#0077F5]/[0.05]">
                        <td
                          colSpan={7}
                          className="px-4 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-[#0077F5]"
                        >
                          Recess / Break Time · 10:15 AM – 10:30 AM
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'notices' && (
          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0077F5]">
                    {n.priority} · {n.audience}
                  </span>
                  <span className="tabular-nums text-[#64748B]">{n.publishedDate}</span>
                </div>
                <h4 className="mt-1.5 font-display text-base font-bold text-[#12151C]">
                  {n.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Rail (3 Cols: Quick Actions + Upcoming Events + Circulars) */}
      <div className="space-y-5 xl:col-span-3">
        <QuickActionsPanel
          title="Quick Actions"
          actions={[
            {
              label: 'Report Card',
              icon: Printer,
              onClick: () => {
                if (latestExam) {
                  setDocModal({
                    kind: 'report-card',
                    exam: latestExam,
                    student: child,
                    rank: 1,
                    totalInClass: 4,
                  });
                } else {
                  setTab('results');
                }
              },
            },
            {
              label: 'Student ID',
              icon: IdCard,
              onClick: () =>
                setDocModal({
                  kind: 'id-card',
                  template: 'navy',
                  category: 'Student',
                  items: [buildStudentIdCardItem(child)],
                }),
            },
            {
              label: 'Fee Challan',
              icon: CreditCard,
              onClick: () => {
                if (childFees[0]) {
                  setDocModal({
                    kind: childFees[0].status === 'Paid' ? 'fee-receipt' : 'fee-voucher',
                    fee: childFees[0],
                    student: child,
                  });
                } else {
                  setTab('fees');
                }
              },
            },
            { label: 'Timetable', icon: Calendar, onClick: () => setTab('timetable') },
            { label: 'Exam Marks', icon: Award, onClick: () => setTab('results') },
            { label: 'Circulars', icon: Megaphone, onClick: () => setTab('notices') },
          ]}
        />

        <UpcomingEventsPanel
          title="Upcoming Events"
          events={upcomingEvents}
          onViewAll={() => setTab('notices')}
        />

        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#12151C]">School Circulars</h3>
            <button
              type="button"
              onClick={() => setTab('notices')}
              className="text-[11px] font-semibold text-[#0077F5] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="mt-3 space-y-2.5">
            {notices.slice(0, 3).map((n) => (
              <div key={n.id} className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#0077F5] tabular-nums">
                  {n.publishedDate}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#12151C] line-clamp-1">{n.title}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {docModal && (
        <PrintableDocumentModal
          branding={branding}
          doc={docModal}
          onClose={() => setDocModal(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
};

/* ============================================================================
   2. STUDENT PORTAL (Executive 12-Col Layout + Charts + Quick Actions)
   ============================================================================ */
export const StudentPortalView: React.FC<{
  account: PortalAccount;
  onToast: (msg: string) => void;
}> = ({ account, onToast }) => {
  const store = usePlatformStore();
  const schoolId = account.schoolId || 'sch-1';
  const branding = store.getSchoolBranding(schoolId);
  const [docModal, setDocModal] = useState<PrintableDocPayload | null>(null);

  const student = useMemo(() => {
    const linkedId = account.linkedStudentIds?.[0];
    return (
      store.students.find((s) => s.id === linkedId) ||
      store.students.find((s) => s.schoolId === schoolId)
    );
  }, [store.students, account.linkedStudentIds, schoolId]);

  const myExams = useMemo(
    () => store.exams.filter((e) => e.studentId === student?.id),
    [store.exams, student?.id]
  );
  const myFees = useMemo(
    () => store.fees.filter((f) => f.studentId === student?.id),
    [store.fees, student?.id]
  );
  const myTimetable = useMemo(
    () =>
      store.timetable.filter(
        (t) =>
          t.schoolId === schoolId &&
          t.className === student?.className &&
          t.section === student?.section
      ),
    [store.timetable, schoolId, student?.className, student?.section]
  );
  const myNotices = useMemo(
    () =>
      store.announcements.filter(
        (a) =>
          a.schoolId === schoolId &&
          (a.audience === 'Everyone' || a.audience === 'Parents & Students')
      ),
    [store.announcements, schoolId]
  );
  const examSchedules = useMemo(
    () =>
      store.examSchedules.filter((e) => {
        if (e.schoolId !== schoolId) return false;
        const lower = e.className.toLowerCase();
        return lower.includes('all') || (student ? lower.includes(student.className.toLowerCase()) : true);
      }),
    [store.examSchedules, schoolId, student]
  );

  const myHomework = useMemo(
    () =>
      store.homework.filter(
        (hw) =>
          hw.schoolId === schoolId &&
          student &&
          hw.className === student.className &&
          (hw.section === 'All' || hw.section === student.section)
      ),
    [store.homework, schoolId, student]
  );

  if (!student) return null;

  const todayAtt = store.attendance[student.id] || 'Present';
  const latestExam = myExams[0];
  const marksEntries = latestExam ? (Object.entries(latestExam.marks) as [string, number][]) : [];
  const latestPct = latestExam
    ? Math.round(
        (marksEntries.reduce((a, [, b]) => a + b, 0) / (Math.max(1, marksEntries.length) * 100)) *
          100
      )
    : 0;

  const subjectChartData =
    marksEntries.length > 0
      ? marksEntries.map(([subject, score]) => ({ subject: subject.slice(0, 6), score }))
      : [
          { subject: 'Math', score: 90 },
          { subject: 'Eng', score: 85 },
          { subject: 'Phy', score: 88 },
          { subject: 'Chem', score: 82 },
          { subject: 'Comp', score: 95 },
        ];

  const presentDays = Math.round((student.attendanceRate / 100) * 120);
  const absentDays = Math.max(1, Math.round(((100 - student.attendanceRate) / 100) * 90));
  const leaveDays = Math.max(0, 120 - presentDays - absentDays);

  const upcomingEvents = [
    ...examSchedules.slice(0, 2).map((ex) => {
      const dt = new Date(ex.startDate);
      return {
        id: ex.id,
        day: Number.isNaN(dt.getTime()) ? '20' : String(dt.getDate()).padStart(2, '0'),
        month: Number.isNaN(dt.getTime())
          ? 'Exam'
          : dt.toLocaleDateString('en-US', { month: 'short' }),
        title: ex.title,
        meta: `09:00 AM · ${student.className}`,
        category: 'Exam',
      };
    }),
    {
      id: 'st-quiz',
      day: '27',
      month: 'Jun',
      title: 'Inter-Class Science Quiz',
      meta: '11:30 AM · Science Lab',
      category: 'Event',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Area (9 Cols) */}
      <div className="space-y-5 xl:col-span-9 min-w-0">
        <DashboardWelcomeBanner
          userName={student.name}
          subtitle={`${student.className} · Section ${student.section} · Admission No. ${student.admissionNo} · View timetable, results & ID card.`}
          brandTitle={branding.schoolName}
          brandTagline={branding.tagline || 'Student Learning Portal'}
          brandLogoText={branding.logoText}
          roleLabel={`Student · ${student.className}-${student.section}`}
        />

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <KpiStatCard
            label="My Attendance"
            value={`${student.attendanceRate}%`}
            trendText={todayAtt}
            subtext="today's status"
            tone="emerald"
            icon={CalendarCheck}
          />
          <KpiStatCard
            label="Latest Exam Score"
            value={latestExam ? `${latestPct}%` : 'Pending'}
            trendText="Term Rank"
            subtext={latestExam ? latestExam.examTitle : 'Awaiting marks'}
            tone="blue"
            icon={Award}
          />
          <KpiStatCard
            label="Tuition Fee Standing"
            value={student.feeStatus}
            trendText="Billing"
            subtext="current cycle"
            tone={student.feeStatus === 'Paid' ? 'emerald' : 'amber'}
            icon={CreditCard}
          />
          <KpiStatCard
            label="Weekly Periods"
            value={myTimetable.length}
            trendText="Active"
            subtext={`${student.className}-${student.section}`}
            tone="indigo"
            icon={BookOpen}
          />
        </div>

        {/* 2-Column Analytics Charts Row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-[#12151C]">
                  My Subject Performance
                </h3>
                <p className="text-[11px] text-[#64748B]">Marks obtained out of 100</p>
              </div>
              <span className="rounded-lg bg-[#0077F5]/10 px-2 py-0.5 text-[11px] font-bold text-[#0077F5] tabular-nums">
                {latestExam ? `${latestPct}%` : '88%'}
              </span>
            </div>
            <div className="mt-3 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                  <XAxis
                    dataKey="subject"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0)} / 100`, 'Score']}
                    contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F2', fontSize: 11 }}
                  />
                  <Bar dataKey="score" fill="#0077F5" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DonutOverviewCard
            title="Attendance Overview"
            subtitle="Academic Session Standing"
            centerValue={`${student.attendanceRate}%`}
            centerLabel="Present"
            data={[
              { name: 'Present Days', value: presentDays, color: '#16A34A' },
              { name: 'Absent Days', value: absentDays, color: '#DC2626' },
              { name: 'Leave Days', value: leaveDays, color: '#D97706' },
            ]}
          />
        </div>

        {/* Weekly Class Timetable */}
        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#12151C]">
              My Weekly Class Timetable ({student.className} - {student.section})
            </h3>
            <Calendar className="h-4 w-4 text-[#0077F5]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF2] bg-[#F6F8FC] text-[#475569]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Period</th>
                  {WEEK_DAYS.slice(0, 5).map((d) => (
                    <th key={d} className="px-3 py-2.5 font-semibold">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {PERIODS.slice(0, 5).map((p) => (
                  <tr key={p}>
                    <td className="px-3 py-2.5 font-bold text-[#12151C]">P{p}</td>
                    {WEEK_DAYS.slice(0, 5).map((d) => {
                      const slot = myTimetable.find((s) => s.day === d && s.period === p);
                      return (
                        <td key={d} className="px-3 py-2.5">
                          {slot ? (
                            <div className="rounded-lg bg-[#F6F8FC] px-2 py-1.5 border border-[#EEF2F7]">
                              <p className="font-semibold text-[#12151C]">{slot.subject}</p>
                              <p className="text-[10px] text-[#64748B]">{slot.room}</p>
                            </div>
                          ) : (
                            <span className="text-[#CBD5E1]">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Homework & Classwork Assigned by Class Teachers */}
        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#12151C]">
                Homework &amp; Classwork Assignments ({myHomework.length})
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Assigned by your teachers for {student.className} - {student.section}
              </p>
            </div>
          </div>
          {myHomework.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-[#D8E0EC] bg-[#F8FAFC] p-4 text-center text-xs text-[#64748B]">
              No active homework assigned for your class yet.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {myHomework.map((hw) => (
                <div
                  key={hw.id}
                  className="rounded-xl border border-[#E2E8F2] bg-[#F8FAFC] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#0077F5]">{hw.subject}</span>
                    <span className="font-semibold text-[#64748B] tabular-nums">
                      Due: {hw.dueDate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#12151C]">{hw.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                    {hw.description}
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-[#64748B]">
                    Teacher: {hw.assignedBy}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Rail (3 Cols: Quick Actions + Upcoming Exams + Notices) */}
      <div className="space-y-5 xl:col-span-3">
        <QuickActionsPanel
          title="Quick Actions"
          actions={[
            {
              label: 'Student ID',
              icon: IdCard,
              onClick: () =>
                setDocModal({
                  kind: 'id-card',
                  template: 'blue',
                  category: 'Student',
                  items: [buildStudentIdCardItem(student)],
                }),
            },
            {
              label: 'Report Card',
              icon: Printer,
              onClick: () => {
                if (latestExam) {
                  setDocModal({
                    kind: 'report-card',
                    exam: latestExam,
                    student,
                    rank: 1,
                    totalInClass: 4,
                  });
                } else {
                  onToast('No published exam report card yet.');
                }
              },
            },
            {
              label: 'Fee Slip',
              icon: CreditCard,
              onClick: () => {
                if (myFees[0]) {
                  setDocModal({
                    kind: myFees[0].status === 'Paid' ? 'fee-receipt' : 'fee-voucher',
                    fee: myFees[0],
                    student,
                  });
                } else {
                  onToast('No fee voucher found for current cycle.');
                }
              },
            },
            {
              label: 'Timetable',
              icon: Calendar,
              onClick: () => onToast(`Viewing weekly schedule for ${student.className}-${student.section}`),
            },
            {
              label: 'Notices',
              icon: Megaphone,
              onClick: () => onToast(`${myNotices.length} campus announcements active`),
            },
            {
              label: 'Session Info',
              icon: FileText,
              onClick: () => onToast(`Session ${branding.academicSession} · ${branding.schoolTimings}`),
            },
          ]}
        />

        <UpcomingEventsPanel title="Upcoming Exams & Events" events={upcomingEvents} />

        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#12151C]">School Notices</h3>
            <Megaphone className="h-4 w-4 text-[#0077F5]" />
          </div>
          <div className="mt-3 space-y-2.5">
            {myNotices.slice(0, 3).map((n) => (
              <div key={n.id} className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#0077F5] tabular-nums">
                  {n.publishedDate}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#12151C]">{n.title}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {docModal && (
        <PrintableDocumentModal
          branding={branding}
          doc={docModal}
          onClose={() => setDocModal(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
};

/* ============================================================================
   3. STAFF PORTAL (Executive 12-Col Layout + Charts + Quick Actions)
   ============================================================================ */
export const StaffPortalView: React.FC<{
  account: PortalAccount;
  onToast: (msg: string) => void;
}> = ({ account, onToast }) => {
  const store = usePlatformStore();
  const schoolId = account.schoolId || 'sch-1';
  const branding = store.getSchoolBranding(schoolId);
  const [docModal, setDocModal] = useState<PrintableDocPayload | null>(null);

  const staffRecord = useMemo(
    () =>
      store.staffMembers.find(
        (s) => s.schoolId === schoolId && s.email.toLowerCase() === account.email.toLowerCase()
      ) || store.staffMembers.find((s) => s.schoolId === schoolId),
    [store.staffMembers, schoolId, account.email]
  );

  const [tasks, setTasks] = useState([
    {
      id: 't1',
      title: 'Morning Campus Equipment & Lab Readiness Audit',
      due: '08:15 AM',
      done: true,
    },
    {
      id: 't2',
      title: 'Prepare Chemistry & Computer Lab Setup for Grade 10 Practical',
      due: '10:30 AM',
      done: false,
    },
    {
      id: 't3',
      title: 'Update Library & Inventory Asset Register',
      due: '12:30 PM',
      done: false,
    },
    {
      id: 't4',
      title: 'Submit Daily Facilities & Maintenance Log to Admin Office',
      due: '01:30 PM',
      done: false,
    },
  ]);

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    onToast('Updated assigned staff task status');
  };

  const notices = store.announcements.filter((a) => a.schoolId === schoolId);
  const myAttendance = staffRecord ? store.staffAttendance[staffRecord.id] || 'Present' : 'Present';
  const doneCount = tasks.filter((t) => t.done).length;
  const pendingCount = tasks.length - doneCount;
  const completionPct = Math.round((doneCount / Math.max(1, tasks.length)) * 100);

  const openSalarySlip = () => {
    if (!staffRecord) return;
    setDocModal({
      kind: 'salary-slip',
      month: 'November 2026',
      memberName: staffRecord.name,
      employeeId: staffRecord.employeeId,
      designation: staffRecord.designation,
      department: staffRecord.department,
      basicSalary: staffRecord.salaryPKR,
      allowances: 3500,
      deductions: 0,
      attendanceDays: 26,
    });
  };

  const staffEvents = [
    {
      id: 'st-ev-1',
      day: '20',
      month: 'Jun',
      title: 'Monthly Staff Coordination Brief',
      meta: '02:00 PM · Conference Room',
      category: 'Meeting',
    },
    {
      id: 'st-ev-2',
      day: '25',
      month: 'Jun',
      title: 'Mid Term Exam Room Readiness',
      meta: '07:30 AM · All Blocks',
      category: 'Duty',
    },
    {
      id: 'st-ev-3',
      day: '30',
      month: 'Jun',
      title: 'Monthly Payroll & Slip Release',
      meta: 'Accounts Office',
      category: 'Payroll',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Area (9 Cols) */}
      <div className="space-y-5 xl:col-span-9 min-w-0">
        <DashboardWelcomeBanner
          userName={account.fullName}
          subtitle={`${account.designation} · ${
            staffRecord?.department || 'Campus Operations'
          } · Track daily campus duties, attendance standing & monthly salary slips.`}
          brandTitle={branding.schoolName}
          brandTagline={branding.tagline || 'Campus Staff Portal'}
          brandLogoText={branding.logoText}
          roleLabel={`Staff · ${staffRecord?.employeeId || 'EMP'}`}
        />

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <KpiStatCard
            label="Today's Attendance"
            value={myAttendance}
            trendText="96%"
            subtext="monthly record"
            tone="emerald"
            icon={CalendarCheck}
          />
          <KpiStatCard
            label="Tasks Completed"
            value={`${doneCount} / ${tasks.length}`}
            trendText={`${completionPct}%`}
            subtext="today's checklist"
            tone="blue"
            icon={ClipboardList}
          />
          <KpiStatCard
            label="Monthly Salary"
            value={formatPKR(staffRecord?.salaryPKR || 34000)}
            trendText="Active"
            subtext="payroll grade"
            tone="indigo"
            icon={Wallet}
            onClick={openSalarySlip}
          />
          <KpiStatCard
            label="Campus Notices"
            value={notices.length}
            trendText="Updated"
            subtext="school circulars"
            tone="navy"
            icon={Megaphone}
          />
        </div>

        {/* 2-Column Analytics Charts Row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-[#12151C]">
                  Campus Attendance Summary
                </h3>
                <p className="text-[11px] text-[#64748B]">Live staff attendance counts from database</p>
              </div>
              <span className="rounded-lg bg-[#0077F5]/10 px-2 py-0.5 text-[11px] font-bold text-[#0077F5] tabular-nums">
                {Object.keys(store.staffAttendance).length} Marked
              </span>
            </div>
            <div className="mt-3 h-44 w-full">
              {(() => {
                const values = Object.values(store.staffAttendance);
                if (values.length === 0) {
                  return (
                    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#E2E8F2] text-xs text-[#64748B]">
                      No staff attendance marked yet today
                    </div>
                  );
                }
                const chartData = [
                  { day: 'Present', rate: values.filter((v) => v === 'Present').length },
                  { day: 'Late', rate: values.filter((v) => v === 'Late').length },
                  { day: 'Leave', rate: values.filter((v) => v === 'Leave').length },
                  { day: 'Absent', rate: values.filter((v) => v === 'Absent').length },
                ];
                return (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis allowDecimals={false} hide />
                      <Tooltip
                        formatter={(val) => [Number(val ?? 0), 'Staff']}
                        contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F2', fontSize: 11 }}
                      />
                      <Bar dataKey="rate" fill="#0077F5" radius={[6, 6, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                );
              })()}
            </div>
          </div>

          <DonutOverviewCard
            title="Daily Duty Progress"
            subtitle="Interactive shift completion"
            centerValue={`${completionPct}%`}
            centerLabel="Done"
            data={[
              { name: 'Completed', value: doneCount, color: '#16A34A' },
              { name: 'Remaining', value: pendingCount, color: '#0077F5' },
            ]}
          />
        </div>

        {/* Interactive Assigned Daily Campus Duties */}
        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#12151C]">
              Assigned Daily Campus Duties
            </h3>
            <span className="text-xs font-semibold text-[#0077F5] tabular-nums">
              {doneCount} of {tasks.length} completed
            </span>
          </div>
          {tasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTask(t.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                t.done
                  ? 'border-[#16A34A]/30 bg-[#16A34A]/[0.04]'
                  : 'border-[#E2E8F2] bg-[#F6F8FC] hover:border-[#0077F5]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2
                  className={`h-4.5 w-4.5 shrink-0 ${
                    t.done ? 'text-[#16A34A]' : 'text-[#CBD5E1]'
                  }`}
                />
                <span
                  className={`text-xs font-semibold ${
                    t.done ? 'line-through text-[#64748B]' : 'text-[#12151C]'
                  }`}
                >
                  {t.title}
                </span>
              </div>
              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#64748B]">
                {t.due}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Right Rail (3 Cols: Quick Actions + Schedule + Notices) */}
      <div className="space-y-5 xl:col-span-3">
        <QuickActionsPanel
          title="Quick Actions"
          actions={[
            {
              label: 'Salary Slip',
              icon: Printer,
              onClick: openSalarySlip,
            },
            {
              label: 'Staff ID Card',
              icon: IdCard,
              onClick: () => {
                if (staffRecord) {
                  setDocModal({
                    kind: 'id-card',
                    template: 'navy',
                    category: 'Staff',
                    items: [buildStaffIdCardItem(staffRecord)],
                  });
                }
              },
            },
            {
              label: 'Complete All',
              icon: CheckCircle2,
              onClick: () => {
                setTasks((prev) => prev.map((t) => ({ ...t, done: true })));
                onToast('Marked all assigned duties as completed');
              },
            },
            {
              label: 'Reset Duties',
              icon: RotateCcw,
              onClick: () => {
                setTasks((prev) => prev.map((t, i) => ({ ...t, done: i === 0 })));
                onToast('Reset daily task checklist');
              },
            },
            {
              label: 'Timings',
              icon: Calendar,
              onClick: () => onToast(`Campus hours: ${branding.schoolTimings}`),
            },
            {
              label: 'Notices',
              icon: Megaphone,
              onClick: () => onToast(`${notices.length} active school notices`),
            },
          ]}
        />

        <UpcomingEventsPanel title="Upcoming Schedule" events={staffEvents} />

        <div className="rounded-2xl border border-[#E2E8F2] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#12151C]">School Notices</h3>
            <Megaphone className="h-4 w-4 text-[#0077F5]" />
          </div>
          <div className="mt-3 space-y-2.5">
            {notices.slice(0, 3).map((n) => (
              <div key={n.id} className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-3">
                <p className="text-[10px] font-bold text-[#0077F5] tabular-nums">
                  {n.publishedDate}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#12151C]">{n.title}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {docModal && (
        <PrintableDocumentModal
          branding={branding}
          doc={docModal}
          onClose={() => setDocModal(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Megaphone,
  Plus,
  Receipt,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  formatPKR,
  generateSecurePassword,
  getTodayISO,
} from '../../context/PlatformStoreContext';
import { PERMISSION_LABELS } from '../../data/dashboardMockData';
import {
  AnnouncementAudience,
  AnnouncementPriority,
  ClassSectionRecord,
  ExamResultRecord,
  ExamScheduleRecord,
  ExpenseCategory,
  ExpenseRecord,
  FeeRecord,
  HomeworkAssignment,
  IncomeRecord,
  PortalAccount,
  SchoolAnnouncement,
  SchoolPermissionKey,
  StaffMemberRecord,
  StudentRecord,
  TeacherRecord,
  TimetableSlot,
  UserRole,
  WeekDay,
} from '../../types';
import { AdminModalShell, ModalSectionCard } from './SuperAdminModals';

const inputClass =
  'w-full rounded-xl border border-[#D8E0EC] bg-white px-3.5 py-2.5 text-sm text-[#12151C] placeholder:text-slate-400 transition-colors focus:border-[#0077F5] focus:outline-none focus:ring-2 focus:ring-[#0077F5]/15';
const labelClass = 'mb-1.5 block text-xs font-semibold text-[#334155]';

/* Reusable Passport Portrait Photo Uploader (resized to lightweight crisp data URL for cloud profile & PVC ID cards) */
const PhotoUploadField: React.FC<{
  label: string;
  nameFallback: string;
  photoUrl?: string;
  onChange: (url?: string) => void;
}> = ({ label, nameFallback, photoUrl, onChange }) => {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 360;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onChange(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          onChange(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const initials = (nameFallback || 'ID')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F2] bg-[#F8FAFD] p-3">
      <div className="flex items-center gap-3">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={nameFallback || 'Portrait'}
            className="h-14 w-12 shrink-0 rounded-xl border-2 border-[#0077F5]/30 object-cover object-top"
          />
        ) : (
          <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white font-display text-sm font-extrabold text-[#64748B]">
            {initials || 'ID'}
          </div>
        )}
        <div>
          <p className="text-xs font-bold text-[#12151C]">{label}</p>
          <p className="text-[11px] text-[#64748B]">
            Used directly on printable CR80 PVC ID Cards &amp; Official PDF Profiles.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#0077F5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0065D1] cursor-pointer">
          <Upload className="h-3.5 w-3.5" />
          <span>{photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
        {photoUrl && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
};

/* 1. STUDENT ADMISSION / EDIT MODAL (Full Master Spec Fields + Approval Flow) */
export const StudentFormModal: React.FC<{
  schoolId: string;
  existing?: StudentRecord | null;
  defaultStatus?: StudentRecord['status'];
  onClose: () => void;
  onSave: (data: Omit<StudentRecord, 'id'>) => void;
}> = ({ schoolId, existing, defaultStatus = 'Active', onClose, onSave }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [admissionNo, setAdmissionNo] = useState(
    existing?.admissionNo ?? `DNX-2026-${Math.floor(1100 + Math.random() * 8800)}`
  );
  const [registrationNo, setRegistrationNo] = useState(
    existing?.registrationNo ?? `REG-26-${Math.floor(100 + Math.random() * 899)}`
  );
  const [gender, setGender] = useState<'Male' | 'Female'>(existing?.gender ?? 'Male');
  const [dob, setDob] = useState(existing?.dob ?? '2012-05-15');
  const [className, setClassName] = useState(existing?.className ?? 'Grade 10');
  const [section, setSection] = useState(existing?.section ?? 'A');
  const [guardianName, setGuardianName] = useState(existing?.guardianName ?? '');
  const [guardianRelation, setGuardianRelation] = useState(existing?.guardianRelation ?? 'Father');
  const [phone, setPhone] = useState(existing?.phone ?? '+92 300 ');
  const [emergencyPhone, setEmergencyPhone] = useState(existing?.emergencyPhone ?? '+92 321 ');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(existing?.photoUrl);
  const [previousSchool, setPreviousSchool] = useState(existing?.previousSchool ?? '');
  const [feeStatus, setFeeStatus] = useState<StudentRecord['feeStatus']>(
    existing?.feeStatus ?? 'Paid'
  );
  const [status, setStatus] = useState<NonNullable<StudentRecord['status']>>(
    existing?.status ?? defaultStatus ?? 'Active'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !guardianName.trim()) return;
    onSave({
      schoolId,
      admissionNo: admissionNo.trim(),
      registrationNo: registrationNo.trim() || undefined,
      name: name.trim(),
      gender,
      dob,
      className,
      section,
      academicSession: existing?.academicSession ?? '2026–2027',
      guardianName: guardianName.trim(),
      guardianRelation: guardianRelation.trim() || 'Father',
      phone: phone.trim(),
      emergencyPhone: emergencyPhone.trim() || undefined,
      address: address.trim() || undefined,
      photoUrl,
      previousSchool: previousSchool.trim() || undefined,
      feeStatus,
      attendanceRate: existing?.attendanceRate ?? 100,
      admissionDate: existing?.admissionDate ?? getTodayISO(),
      status,
      history: existing?.history ?? [],
    });
  };

  return (
    <AdminModalShell
      badge="Student Admission Desk"
      icon={UserPlus}
      title={existing ? `Edit Student · ${existing.name}` : 'New Student Admission'}
      subtitle="Captures complete admission profile, passport photo, guardian contact, location, and academic placement."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ModalSectionCard title="1. Student Identity, Photo & Academic Placement" icon={UserPlus}>
          <PhotoUploadField
            label="Student Passport Photo"
            nameFallback={name || 'ST'}
            photoUrl={photoUrl}
            onChange={setPhotoUrl}
          />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Student Full Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Abdullah Usman"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Admission No *</label>
                <input
                  required
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value)}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
              <div>
                <label className={labelClass}>Registration No</label>
                <input
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                  className={inputClass}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Class / Grade</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className={inputClass}
                >
                  {['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Section</label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className={inputClass}
                >
                  {['A', 'B', 'C'].map((s) => (
                    <option key={s} value={s}>
                      Section {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </ModalSectionCard>

        <ModalSectionCard title="2. Guardian Contact & Enrollment Status" icon={ShieldCheck}>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Guardian Full Name *</label>
              <input
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Father / Guardian name"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Guardian Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Emergency Phone</label>
                <input
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Previous School (Optional)</label>
              <input
                value={previousSchool}
                onChange={(e) => setPreviousSchool(e.target.value)}
                placeholder="e.g., Beacon Primary School"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Admission Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as NonNullable<StudentRecord['status']>)}
                  className={inputClass}
                >
                  <option value="Active">Active (Approved)</option>
                  <option value="Pending Approval">Pending Approval</option>
                  <option value="Withdrawn">Withdrawn / Transfer</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Fee Standing</label>
                <select
                  value={feeStatus}
                  onChange={(e) => setFeeStatus(e.target.value as StudentRecord['feeStatus'])}
                  className={inputClass}
                >
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Residential Address</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Street / Sector / City"
                className={inputClass}
              />
            </div>
          </div>
        </ModalSectionCard>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            {existing
              ? 'Save Student Record'
              : status === 'Pending Approval'
              ? 'Submit for Admin Approval'
              : 'Complete Admission'}
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 1B. BULK CSV STUDENT IMPORT MODAL */
export const BulkStudentImportModal: React.FC<{
  schoolId: string;
  onClose: () => void;
  onImport: (students: Omit<StudentRecord, 'id'>[]) => void;
}> = ({ schoolId, onClose, onImport }) => {
  const [csvText, setCsvText] = useState(
    `Zoya Siddiqui,Grade 8,A,Kamran Siddiqui,+92 300 4412098,Female\nFaisal Mehmood,Grade 9,B,Mehmood Akhtar,+92 321 7781204,Male\nHina Javed,Grade 7,A,Javed Iqbal,+92 333 5590123,Female`
  );

  const parsedRows = csvText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [name, className, section, guardianName, phone, gender] = line
        .split(',')
        .map((c) => c.trim());
      return {
        schoolId,
        admissionNo: `DNX-2026-${Math.floor(4000 + i * 7 + (Date.now() % 90))}`,
        name: name || '',
        className: className || 'Grade 8',
        section: section || 'A',
        guardianName: guardianName || 'Guardian',
        phone: phone || '+92 300 0000000',
        gender: (gender === 'Female' ? 'Female' : 'Male') as 'Male' | 'Female',
        feeStatus: 'Pending' as const,
        attendanceRate: 100,
        admissionDate: getTodayISO(),
        status: 'Active' as const,
      };
    })
    .filter((r) => r.name.length > 0);

  return (
    <AdminModalShell
      badge="Batch Enrollment Utility"
      icon={FileSpreadsheet}
      title="Bulk Import Students (CSV)"
      subtitle="Paste comma-separated rows: Name, Class, Section, Guardian Name, Phone, Gender"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <label className={labelClass}>CSV Rows ({parsedRows.length} students detected)</label>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className={`${inputClass} font-mono text-xs`}
          />
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0}
            onClick={() => onImport(parsedRows)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Import {parsedRows.length} Students</span>
          </button>
        </div>
      </div>
    </AdminModalShell>
  );
};

/* 2. TEACHER MODAL (With Direct Gmail & Password Portal Login Provisioning) */
export const TeacherFormModal: React.FC<{
  schoolId: string;
  existing?: TeacherRecord | null;
  onClose: () => void;
  onSave: (data: Omit<TeacherRecord, 'id'>) => void;
}> = ({ schoolId, existing, onClose, onSave }) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [employeeId, setEmployeeId] = useState(
    existing?.employeeId ?? `EMP-${Math.floor(110 + Math.random() * 880)}`
  );
  const [subject, setSubject] = useState(existing?.subject ?? '');
  const [assignedClasses, setAssignedClasses] = useState(
    existing?.assignedClasses ?? 'Grade 9 A, Grade 10 A'
  );
  const [qualification, setQualification] = useState(existing?.qualification ?? 'M.Sc.');
  const [phone, setPhone] = useState(existing?.phone ?? '+92 300 ');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(existing?.photoUrl);
  const [salaryPKR, setSalaryPKR] = useState(String(existing?.salaryPKR ?? 55000));
  const [status, setStatus] = useState<TeacherRecord['status']>(existing?.status ?? 'Active');

  // Direct Teacher Portal Login Provisioning (saved directly in Supabase users + school_memberships)
  const [createLoginAccount, setCreateLoginAccount] = useState<boolean>(!existing);
  const [portalPassword, setPortalPassword] = useState<string>(() =>
    existing ? '' : generateSecurePassword('TCH')
  );
  const [showPassword, setShowPassword] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCopyCredentials = () => {
    if (!email.trim() || !portalPassword) return;
    const text = `DevNixEdu Teacher Portal Login\nEmail: ${email.trim().toLowerCase()}\nPassword: ${portalPassword}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCreds(true);
    window.setTimeout(() => setCopiedCreds(false), 2200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !subject.trim()) {
      setFormError('Teacher name and primary subject are required.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!existing && createLoginAccount) {
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setFormError('Please enter a valid teacher Gmail / email address to enable direct login.');
        return;
      }
      if (portalPassword.trim().length < 8) {
        setFormError('Teacher login password must be at least 8 characters.');
        return;
      }
    }

    onSave({
      schoolId,
      employeeId: employeeId.trim(),
      name: name.trim(),
      subject: subject.trim(),
      assignedClasses: assignedClasses.trim(),
      qualification: qualification.trim(),
      joiningDate: existing?.joiningDate ?? getTodayISO(),
      phone: phone.trim(),
      email: normalizedEmail,
      address: address.trim() || undefined,
      photoUrl,
      salaryPKR: Number(salaryPKR) || 50000,
      status,
      createLoginAccount: !existing && createLoginAccount,
      portalPassword: !existing && createLoginAccount ? portalPassword.trim() : undefined,
    });
  };

  return (
    <AdminModalShell
      badge="Faculty HR & Direct Portal Access"
      icon={Users}
      title={existing ? `Edit Faculty · ${existing.name}` : 'Add Teacher & Direct Login'}
      subtitle="Register faculty profile and optionally provision their Gmail & password in Supabase so they can sign in immediately."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <PhotoUploadField
          label="Teacher Passport Photo"
          nameFallback={name || 'TC'}
          photoUrl={photoUrl}
          onChange={setPhotoUrl}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Teacher Full Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Imran Ali"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Employee ID</label>
            <input
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Primary Subject *</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Mathematics, Physics"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Qualification</label>
            <input
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder="e.g., M.Phil Physics"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Assigned Classes (Comma-separated)</label>
            <input
              value={assignedClasses}
              onChange={(e) => setAssignedClasses(e.target.value)}
              placeholder="Grade 8 A, Grade 9 B"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              Teacher Gmail / Login Email {!existing && createLoginAccount ? '*' : ''}
            </label>
            <input
              type="email"
              required={!existing && createLoginAccount}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher.name@gmail.com"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Residential Location / Address (Printed on Teacher ID Card)</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., House 41-A, Block M, Model Town, Lahore"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Monthly Salary (PKR)</label>
            <input
              type="number"
              min={0}
              value={salaryPKR}
              onChange={(e) => setSalaryPKR(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TeacherRecord['status'])}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        </div>

        {/* Direct Teacher Login Provisioning Box (on new teacher creation) */}
        {!existing && (
          <div className="rounded-2xl border border-[#0077F5]/25 bg-[#F0F7FF] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0077F5] text-white">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#12151C]">
                    Direct Teacher Portal Login (Supabase Account)
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    Creates an active verified Teacher account immediately using the Gmail &amp; password below so the teacher can sign in directly.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#12151C] cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={createLoginAccount}
                  onChange={(e) => setCreateLoginAccount(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CBD5E1] text-[#0077F5] focus:ring-[#0077F5]"
                />
                <span>Enable</span>
              </label>
            </div>

            {createLoginAccount && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label className={labelClass}>Teacher Portal Password (min 8 chars) *</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={createLoginAccount}
                      minLength={8}
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                      placeholder="Enter initial password"
                      className={`${inputClass} pl-9 pr-10 font-mono text-xs`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#12151C] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-5 flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPortalPassword(generateSecurePassword('TCH'))}
                    className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-xs font-semibold text-[#12151C] hover:border-[#0077F5] hover:text-[#0077F5] cursor-pointer"
                  >
                    Generate
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCredentials}
                    disabled={!email.trim() || !portalPassword}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#12151C] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1E2432] disabled:opacity-50 cursor-pointer"
                  >
                    {copiedCreds ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCreds ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            {existing
              ? 'Save Teacher'
              : createLoginAccount
              ? 'Add Teacher & Create Login'
              : 'Add Teacher'}
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 2B. NON-TEACHING STAFF MODAL */
export const StaffMemberFormModal: React.FC<{
  schoolId: string;
  onClose: () => void;
  onSave: (data: Omit<StaffMemberRecord, 'id'>) => void;
}> = ({ schoolId, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState(`STF-${Math.floor(200 + Math.random() * 799)}`);
  const [department, setDepartment] =
    useState<StaffMemberRecord['department']>('Administration');
  const [designation, setDesignation] = useState('Campus Coordinator');
  const [phone, setPhone] = useState('+92 300 ');
  const [email, setEmail] = useState('');
  const [salaryPKR, setSalaryPKR] = useState('35000');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      schoolId,
      employeeId: employeeId.trim(),
      name: name.trim(),
      department,
      designation: designation.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@school.edu.pk`,
      joiningDate: getTodayISO(),
      salaryPKR: Math.max(0, Number(salaryPKR) || 30000),
      status: 'Active',
    });
  };

  return (
    <AdminModalShell
      badge="Campus Operations HR"
      icon={UserCheck}
      title="Add Non-Teaching Staff Member"
      subtitle="Register reception, accounts, library, lab support, transport, or security staff."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Waqas Ahmed"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Employee ID</label>
            <input
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as StaffMemberRecord['department'])}
              className={inputClass}
            >
              {(
                [
                  'Administration',
                  'Accounts',
                  'Reception',
                  'Library',
                  'Lab Support',
                  'Transport',
                  'Security',
                ] as StaffMemberRecord['department'][]
              ).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Designation *</label>
            <input
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Monthly Salary (PKR)</label>
            <input
              type="number"
              min={0}
              value={salaryPKR}
              onChange={(e) => setSalaryPKR(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Official Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@school.edu.pk"
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Save Staff Member
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 3. CLASS & SECTION MODAL */
export const ClassSectionFormModal: React.FC<{
  schoolId: string;
  teachers: TeacherRecord[];
  onClose: () => void;
  onSave: (data: Omit<ClassSectionRecord, 'id'>) => void;
}> = ({ schoolId, teachers, onClose, onSave }) => {
  const [className, setClassName] = useState('Grade 7');
  const [section, setSection] = useState('A');
  const [description, setDescription] = useState('Middle School Science & Humanities Track');
  const [classTeacher, setClassTeacher] = useState(teachers[0]?.name ?? 'Assigned Teacher');
  const [room, setRoom] = useState('Room 108');
  const [subjectsText, setSubjectsText] = useState(
    'Mathematics, English, General Science, Computer Science, Urdu'
  );
  const [studentCount, setStudentCount] = useState('32');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      schoolId,
      className,
      section,
      description: description.trim() || undefined,
      classTeacher,
      room: room.trim() || 'Room 101',
      subjects: subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      studentCount: Number(studentCount) || 0,
    });
  };

  return (
    <AdminModalShell
      badge="Academic Structure"
      icon={BookOpen}
      title="Create Class & Section"
      subtitle="Define grade level, section, homeroom teacher, and subject list."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Class Name</label>
            <input
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Section</label>
            <input
              required
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Class Teacher</label>
            {teachers.length > 0 ? (
              <select
                value={classTeacher}
                onChange={(e) => setClassTeacher(e.target.value)}
                className={inputClass}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.subject})
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={classTeacher}
                onChange={(e) => setClassTeacher(e.target.value)}
                className={inputClass}
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Room</label>
              <input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Enrolled</label>
              <input
                type="number"
                min={0}
                value={studentCount}
                onChange={(e) => setStudentCount(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Class Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Subjects (Comma-separated)</label>
            <input
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Create Class Section
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 4. FEE PAYMENT / VOUCHER MODAL (With Discounts, Late Fine & Payment Method) */
export const FeePaymentFormModal: React.FC<{
  schoolId: string;
  students: StudentRecord[];
  onClose: () => void;
  onSave: (data: Omit<FeeRecord, 'id'>) => void;
}> = ({ schoolId, students, onClose, onSave }) => {
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [month, setMonth] = useState('December 2026');
  const [totalFee, setTotalFee] = useState('6500');
  const [discountPKR, setDiscountPKR] = useState('0');
  const [lateFinePKR, setLateFinePKR] = useState('0');
  const [paidAmount, setPaidAmount] = useState('6500');
  const [paymentMethod, setPaymentMethod] =
    useState<NonNullable<FeeRecord['paymentMethod']>>('Cash');

  const netPayable = Math.max(
    0,
    (Number(totalFee) || 0) - (Number(discountPKR) || 0) + (Number(lateFinePKR) || 0)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    const total = Math.max(0, Number(totalFee) || 0);
    const discount = Math.max(0, Number(discountPKR) || 0);
    const fine = Math.max(0, Number(lateFinePKR) || 0);
    const net = Math.max(0, total - discount + fine);
    const paid = Math.max(0, Math.min(net, Number(paidAmount) || 0));
    const due = Math.max(0, net - paid);
    const status: FeeRecord['status'] =
      due === 0 ? 'Paid' : paid === 0 ? 'Pending' : 'Partial';
    onSave({
      schoolId,
      receiptNo: `RCP-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      studentId: stu.id,
      studentName: stu.name,
      className: `${stu.className} - ${stu.section}`,
      month,
      totalFee: total,
      discountPKR: discount,
      lateFinePKR: fine,
      paidAmount: paid,
      dueAmount: due,
      paymentMethod,
      status,
      paymentDate: paid > 0 ? getTodayISO() : '—',
    });
  };

  return (
    <AdminModalShell
      badge="Fee Counter & Challan Desk"
      icon={CreditCard}
      title="Generate Fee Challan / Record Payment"
      subtitle="Supports tuition discounts, late fines, payment modes, and automatic receipt numbering."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Select Student *</label>
            <select
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className={inputClass}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.className} - {s.section}) · {s.admissionNo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Billing Month</label>
            <input
              required
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as NonNullable<FeeRecord['paymentMethod']>)
              }
              className={inputClass}
            >
              <option value="Cash">Cash Counter</option>
              <option value="Bank Transfer">Bank Transfer / Challan</option>
              <option value="Online">Online / JazzCash / EasyPaisa</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Total Tuition Fee (PKR)</label>
            <input
              type="number"
              required
              min={0}
              value={totalFee}
              onChange={(e) => setTotalFee(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Discount / Scholarship (PKR)</label>
            <input
              type="number"
              min={0}
              value={discountPKR}
              onChange={(e) => setDiscountPKR(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Late Fee Fine (PKR)</label>
            <input
              type="number"
              min={0}
              value={lateFinePKR}
              onChange={(e) => setLateFinePKR(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>
              Amount Received (Net Payable: {formatPKR(netPayable)})
            </label>
            <input
              type="number"
              required
              min={0}
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Issue Fee Voucher / Receipt
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 5. INCOME ENTRY MODAL */
export const IncomeFormModal: React.FC<{
  schoolId: string;
  onClose: () => void;
  onSave: (data: Omit<IncomeRecord, 'id'>) => void;
}> = ({ schoolId, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IncomeRecord['category']>('Admission Income');
  const [amountPKR, setAmountPKR] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [receivedFrom, setReceivedFrom] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<IncomeRecord['paymentMethod']>('Bank Transfer');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amountPKR) return;
    onSave({
      schoolId,
      receiptNo: `INC-2026-${Math.floor(100 + Math.random() * 899)}`,
      title: title.trim(),
      category,
      amountPKR: Math.max(0, Number(amountPKR) || 0),
      date,
      receivedFrom: receivedFrom.trim() || 'Campus Counter',
      paymentMethod,
    });
  };

  return (
    <AdminModalShell
      badge="Accounts & Treasury"
      icon={Receipt}
      title="Record School Income"
      subtitle="Log admission fees, books & uniform sales, or other institutional income."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Income Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Winter Uniform & Prospectus Sales"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IncomeRecord['category'])}
              className={inputClass}
            >
              <option value="Fee Income">Fee Income</option>
              <option value="Admission Income">Admission Income</option>
              <option value="Books & Uniform">Books & Uniform</option>
              <option value="Other Income">Other Income</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Amount (PKR) *</label>
            <input
              type="number"
              required
              min={1}
              value={amountPKR}
              onChange={(e) => setAmountPKR(e.target.value)}
              placeholder="25000"
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Received From</label>
            <input
              value={receivedFrom}
              onChange={(e) => setReceivedFrom(e.target.value)}
              placeholder="Parent / Bookshop / Donor"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>Mode</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as IncomeRecord['paymentMethod'])
                }
                className={inputClass}
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank</option>
                <option value="Online">Online</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Save Income Receipt
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 6. EXPENSE LEDGER MODAL */
export const ExpenseFormModal: React.FC<{
  schoolId: string;
  onClose: () => void;
  onSave: (data: Omit<ExpenseRecord, 'id'>) => void;
}> = ({ schoolId, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Utilities');
  const [amountPKR, setAmountPKR] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [paidTo, setPaidTo] = useState('');
  const [status, setStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amountPKR) return;
    onSave({
      schoolId,
      voucherNo: `EXP-2026-${Math.floor(100 + Math.random() * 899)}`,
      title: title.trim(),
      category,
      amountPKR: Math.max(0, Number(amountPKR) || 0),
      date,
      paidTo: paidTo.trim() || 'Campus Vendor',
      status,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <AdminModalShell
      badge="Operational Expense Ledger"
      icon={Wallet}
      title="Record School Expense"
      subtitle="Updates the operational Expense Ledger and recalculates Net Cashflow immediately."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Expense Description *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Science Lab Glassware & Microscopes"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className={inputClass}
            >
              {(
                [
                  'Teacher Salaries',
                  'Staff Salaries',
                  'Utilities',
                  'Maintenance',
                  'Stationery',
                  'Lab & Supplies',
                  'Transport & Events',
                  'Other',
                ] as ExpenseCategory[]
              ).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Amount (PKR) *</label>
            <input
              type="number"
              required
              min={1}
              value={amountPKR}
              onChange={(e) => setAmountPKR(e.target.value)}
              placeholder="15000"
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Vendor / Paid To</label>
            <input
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
              placeholder="Vendor or employee name"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'Paid' | 'Pending')}
                className={inputClass}
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Notes (Optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Invoice reference or remarks"
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Save Expense Voucher
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 7. EXAM MARKS ENTRY MODAL (With Absent Flag) */
export const ExamMarksFormModal: React.FC<{
  existing: ExamResultRecord;
  onClose: () => void;
  onSave: (updated: ExamResultRecord) => void;
}> = ({ existing, onClose, onSave }) => {
  const [marks, setMarks] = useState(existing.marks);
  const [absent, setAbsent] = useState(!!existing.absent);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...existing, marks, absent });
  };

  return (
    <AdminModalShell
      badge="Examination Evaluation"
      icon={Award}
      title={`Update Exam Marks · ${existing.studentName}`}
      subtitle={`${existing.examTitle} · ${existing.className} - ${existing.section}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="flex items-center gap-2 rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#12151C] cursor-pointer">
          <input
            type="checkbox"
            checked={absent}
            onChange={(e) => setAbsent(e.target.checked)}
            className="h-4 w-4 accent-[#DC2626]"
          />
          <span>Mark student as Absent for this examination</span>
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(Object.keys(marks) as (keyof ExamResultRecord['marks'])[]).map((subject) => (
            <div key={subject}>
              <label className={labelClass}>{subject} (Out of 100)</label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={absent}
                required
                value={marks[subject]}
                onChange={(e) =>
                  setMarks((prev) => ({
                    ...prev,
                    [subject]: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                  }))
                }
                className={`${inputClass} tabular-nums disabled:opacity-50`}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Save Marks & Recalculate Rank
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 7B. EXAM SCHEDULE MODAL */
export const ExamScheduleModal: React.FC<{
  schoolId: string;
  academicSession: string;
  allowedClasses?: string[];
  isTeacher?: boolean;
  onClose: () => void;
  onSave: (schedule: Omit<ExamScheduleRecord, 'id'>) => void;
}> = ({
  schoolId,
  academicSession,
  allowedClasses = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'],
  isTeacher = false,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(
    isTeacher ? 'Monthly Subject Assessment' : 'Final Term Examinations 2026'
  );
  const [examType, setExamType] = useState<ExamScheduleRecord['examType']>(
    isTeacher ? 'Monthly Test' : 'Final Term'
  );
  const [applyAllGrades, setApplyAllGrades] = useState(!isTeacher);
  const [selectedClasses, setSelectedClasses] = useState<string[]>(
    isTeacher ? (allowedClasses.length > 0 ? [allowedClasses[0]] : []) : []
  );
  const [startDate, setStartDate] = useState('2026-12-10');
  const [endDate, setEndDate] = useState('2026-12-22');
  const [totalMarksPerSubject, setTotalMarks] = useState(isTeacher ? '50' : '100');
  const [passingMarksPerSubject, setPassingMarks] = useState(isTeacher ? '20' : '40');

  const toggleExamClass = (cls: string) => {
    setApplyAllGrades(false);
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const resolvedClassName =
    !isTeacher && applyAllGrades
      ? 'All Grades'
      : selectedClasses.join(', ');

  const canSubmit = Boolean(title.trim() && resolvedClassName.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      schoolId,
      title: title.trim(),
      examType,
      academicSession,
      className: resolvedClassName,
      startDate,
      endDate,
      totalMarksPerSubject: Number(totalMarksPerSubject) || 100,
      passingMarksPerSubject: Number(passingMarksPerSubject) || 40,
      status: 'Upcoming',
    });
  };

  return (
    <AdminModalShell
      badge={isTeacher ? 'Teacher Assessment Desk' : 'Examination Controller'}
      icon={Award}
      title="Create Examination Schedule"
      subtitle={
        isTeacher
          ? 'Schedule a test or exam strictly for your assigned classes.'
          : 'Publish date sheet window and passing criteria for teachers and parents.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Exam Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Exam Type</label>
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value as ExamScheduleRecord['examType'])}
              className={inputClass}
            >
              <option value="Monthly Test">Monthly Test</option>
              <option value="Mid-Term">Mid-Term</option>
              <option value="Final Term">Final Term</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Selected Class Scope</label>
            <div className="flex h-[42px] items-center gap-2 rounded-xl border border-[#D8E0EC] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#12151C]">
              {isTeacher && <Lock className="h-3.5 w-3.5 shrink-0 text-[#0077F5]" />}
              <span className="truncate">
                {resolvedClassName || 'Select at least one class below'}
              </span>
            </div>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#12151C]">
                {isTeacher ? 'Your Assigned Classes (Restricted)' : 'Applicable Classes'}
              </p>
              {isTeacher && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#EBF4FF] px-2 py-0.5 text-[10px] font-bold text-[#0077F5]">
                  <Lock className="h-3 w-3" /> Teacher Scope Locked
                </span>
              )}
            </div>
            {allowedClasses.length === 0 ? (
              <p className="mt-2 text-xs text-rose-600 font-medium">
                No classes have been assigned to your teacher account yet. Ask your School Admin to assign classes first.
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {!isTeacher && (
                  <button
                    type="button"
                    onClick={() => {
                      setApplyAllGrades(true);
                      setSelectedClasses([]);
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      applyAllGrades
                        ? 'border-[#12151C] bg-[#12151C] text-white'
                        : 'border-[#D8E0EC] bg-white text-[#475569] hover:border-[#0077F5]'
                    }`}
                  >
                    All Grades
                  </button>
                )}
                {allowedClasses.map((cls) => {
                  const active = !applyAllGrades && selectedClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleExamClass(cls)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0077F5] bg-[#0077F5] text-white'
                          : 'border-[#D8E0EC] bg-white text-[#475569] hover:border-[#0077F5]'
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Total Marks / Subject</label>
            <input
              type="number"
              value={totalMarksPerSubject}
              onChange={(e) => setTotalMarks(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelClass}>Passing Marks / Subject</label>
            <input
              type="number"
              value={passingMarksPerSubject}
              onChange={(e) => setPassingMarks(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            Publish Exam Schedule
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 8. TIMETABLE SLOT MODAL (WITH CONFLICT DETECTION) */
export const TimetableSlotModal: React.FC<{
  schoolId: string;
  teachers: TeacherRecord[];
  existingSlots: TimetableSlot[];
  availableClasses?: string[];
  onClose: () => void;
  onSave: (slot: Omit<TimetableSlot, 'id'>) => void;
}> = ({
  schoolId,
  teachers,
  existingSlots,
  availableClasses = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'],
  onClose,
  onSave,
}) => {
  const [className, setClassName] = useState(availableClasses[availableClasses.length - 1] || 'Grade 10');
  const [section, setSection] = useState('A');
  const [day, setDay] = useState<WeekDay>('Mon');
  const [period, setPeriod] = useState(4);
  const [subject, setSubject] = useState('Mathematics');
  const [teacherName, setTeacherName] = useState(teachers[0]?.name ?? 'Muhammad Salman');
  const [room, setRoom] = useState('Room 201');

  const PERIOD_TIMES: Record<number, string> = {
    1: '08:00 – 08:45',
    2: '08:45 – 09:30',
    3: '09:30 – 10:15',
    4: '10:30 – 11:15',
    5: '11:15 – 12:00',
    6: '12:00 – 12:45',
  };

  const teacherConflict = existingSlots.find(
    (s) => s.day === day && s.period === period && s.teacherName === teacherName
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSave({
      schoolId,
      className,
      section,
      day,
      period,
      timeRange: PERIOD_TIMES[period] || '08:00 – 08:45',
      subject: subject.trim(),
      teacherName,
      room: room.trim() || 'Room 101',
    });
  };

  return (
    <AdminModalShell
      badge="Weekly Schedule Planner"
      icon={Calendar}
      title="Schedule Timetable Period"
      subtitle="Assign a class period with automatic teacher conflict checking."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Class</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className={inputClass}
            >
              {availableClasses.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className={inputClass}
            >
              {['A', 'B', 'C'].map((s) => (
                <option key={s} value={s}>
                  Section {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Day of Week</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as WeekDay)}
              className={inputClass}
            >
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekDay[]).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Period & Time</label>
            <select
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
              className={inputClass}
            >
              {Object.entries(PERIOD_TIMES).map(([p, time]) => (
                <option key={p} value={p}>
                  Period {p} ({time})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Subject *</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Teacher</label>
            {teachers.length > 0 ? (
              <select
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className={inputClass}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.subject})
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className={inputClass}
              />
            )}
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Classroom / Lab</label>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {teacherConflict && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Schedule Conflict:</strong> {teacherName} is already scheduled on{' '}
              {teacherConflict.day} Period {teacherConflict.period} for{' '}
              {teacherConflict.className} - {teacherConflict.section} ({teacherConflict.subject}).
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Add Period to Timetable
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 9. ANNOUNCEMENT MODAL (With Multi-Channel Delivery Selector) */
export const AnnouncementFormModal: React.FC<{
  schoolId: string;
  authorName: string;
  onClose: () => void;
  onSave: (notice: Omit<SchoolAnnouncement, 'id'>) => void;
}> = ({ schoolId, authorName, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AnnouncementAudience>('Everyone');
  const [priority, setPriority] = useState<AnnouncementPriority>('Important');
  const [channel, setChannel] =
    useState<NonNullable<SchoolAnnouncement['channel']>>('Notice + SMS / WhatsApp');
  const [expiryDate, setExpiryDate] = useState('2026-12-20');
  const [pinned, setPinned] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    onSave({
      schoolId,
      title: title.trim(),
      message: message.trim(),
      audience,
      priority,
      channel,
      authorName,
      publishedDate: getTodayISO(),
      expiryDate,
      pinned,
    });
  };

  return (
    <AdminModalShell
      badge="Campus Broadcast Center"
      icon={Megaphone}
      title="Publish School Announcement"
      subtitle="Distribute circulars across Notice Board, Parent/Student Portals, Email & SMS/WhatsApp."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Announcement Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Winter Break & Result Card Distribution Dates"
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Target Audience</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
              className={inputClass}
            >
              <option value="Everyone">Everyone</option>
              <option value="Teachers Only">Teachers Only</option>
              <option value="Administration">Administration</option>
              <option value="Parents & Students">Parents & Students</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Delivery Channel</label>
            <select
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value as NonNullable<SchoolAnnouncement['channel']>)
              }
              className={inputClass}
            >
              <option value="Notice Board">School Notice Board</option>
              <option value="Notice + Email">Notice Board + Email Alert</option>
              <option value="Notice + SMS / WhatsApp">Notice Board + SMS / WhatsApp</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
              className={inputClass}
            >
              <option value="Normal">Normal</option>
              <option value="Important">Important</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Display Until</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Notice Message *</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write the full circular or notice details..."
            className={inputClass}
          />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-[#12151C] cursor-pointer">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            className="h-4 w-4 accent-[#0077F5]"
          />
          <span>Pin notice to top of school board</span>
        </label>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
          >
            Publish Announcement
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 10. COMPLETE USER & ROLE PROVISIONING MODAL (Teacher, Accountant, Receptionist, Parent, Student, Staff) */
type SchoolAssignableRole =
  | 'Teacher'
  | 'Accountant'
  | 'Receptionist'
  | 'Parent'
  | 'Student'
  | 'Staff';

const STAFF_ASSIGNABLE_PERMISSIONS: SchoolPermissionKey[] = [
  'academics',
  'students',
  'teachers',
  'attendance',
  'exams',
  'timetable',
  'fees',
  'expenses',
  'documents',
  'announcements',
  'reports',
  'branding',
  'security',
];

const ROLE_DEFAULT_PERMS: Record<SchoolAssignableRole, SchoolPermissionKey[]> = {
  Teacher: ['students', 'attendance', 'exams', 'timetable', 'announcements'],
  Accountant: ['fees', 'expenses', 'reports', 'documents', 'announcements'],
  Receptionist: ['students', 'documents', 'announcements', 'timetable'],
  Parent: ['announcements'],
  Student: ['announcements'],
  Staff: ['announcements'],
};

const ROLE_DEFAULT_DESIGNATION: Record<SchoolAssignableRole, string> = {
  Teacher: 'Subject Teacher',
  Accountant: 'Senior Accounts Officer',
  Receptionist: 'Admissions & Front Desk Officer',
  Parent: 'Parent / Guardian',
  Student: 'Enrolled Student',
  Staff: 'Campus Operations Staff',
};

export const StaffAccessModal: React.FC<{
  schoolId: string;
  students?: StudentRecord[];
  availableClasses?: string[];
  existing?: PortalAccount | null;
  onClose: () => void;
  onSave: (data: Omit<PortalAccount, 'id' | 'createdAt' | 'lastLogin'>) => void;
}> = ({
  schoolId,
  students = [],
  availableClasses = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'],
  existing,
  onClose,
  onSave,
}) => {
  const initialRole: SchoolAssignableRole =
    existing &&
    (['Teacher', 'Accountant', 'Receptionist', 'Parent', 'Student', 'Staff'] as UserRole[]).includes(
      existing.role
    )
      ? (existing.role as SchoolAssignableRole)
      : 'Teacher';

  const [role, setRole] = useState<SchoolAssignableRole>(initialRole);
  const [fullName, setFullName] = useState(existing?.fullName ?? '');
  const [designation, setDesignation] = useState(
    existing?.designation ?? ROLE_DEFAULT_DESIGNATION[initialRole]
  );
  const [email, setEmail] = useState(existing?.email ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '+92 300 ');
  const [password, setPassword] = useState(
    existing?.password ?? generateSecurePassword('USR')
  );
  const [status, setStatus] = useState<'Active' | 'Suspended'>(existing?.status ?? 'Active');
  const [permissions, setPermissions] = useState<SchoolPermissionKey[]>(
    existing?.permissions ?? ROLE_DEFAULT_PERMS[initialRole]
  );
  const [assignedClasses, setAssignedClasses] = useState<string[]>(
    existing?.assignedClasses ?? ['Grade 9', 'Grade 10']
  );
  const [linkedStudentIds, setLinkedStudentIds] = useState<string[]>(
    existing?.linkedStudentIds ?? (students[0] ? [students[0].id] : [])
  );
  const [copied, setCopied] = useState(false);

  const handleRoleSwitch = (nextRole: SchoolAssignableRole) => {
    setRole(nextRole);
    if (!existing) {
      setDesignation(ROLE_DEFAULT_DESIGNATION[nextRole]);
      setPermissions(ROLE_DEFAULT_PERMS[nextRole]);
      setPassword(generateSecurePassword(nextRole.slice(0, 3).toUpperCase()));
    }
  };

  const togglePerm = (perm: SchoolPermissionKey) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const toggleClass = (cls: string) => {
    setAssignedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const toggleLinkedStudent = (stuId: string) => {
    setLinkedStudentIds((prev) =>
      prev.includes(stuId) ? prev.filter((id) => id !== stuId) : [...prev, stuId]
    );
  };

  const handleCopyCreds = () => {
    navigator.clipboard?.writeText(
      `DevNixEdu Portal Access (${role})\nEmail: ${email}\nPassword: ${password}`
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password.trim()) return;
    onSave({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim(),
      phone: phone.trim(),
      role,
      designation: designation.trim() || ROLE_DEFAULT_DESIGNATION[role],
      schoolId,
      status,
      permissions,
      assignedClasses: role === 'Teacher' ? assignedClasses : [],
      linkedStudentIds: role === 'Parent' || role === 'Student' ? linkedStudentIds : undefined,
    });
  };

  return (
    <AdminModalShell
      badge="Role-Based Access Provisioning"
      icon={KeyRound}
      title={existing ? `Edit Portal Access · ${existing.fullName}` : 'Create School User Account'}
      subtitle="Provision login access for Teachers, Accountants, Receptionists, Parents, Students, or Staff."
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 6 School Roles Selector */}
        <div>
          <label className={labelClass}>Portal Role</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(
              ['Teacher', 'Accountant', 'Receptionist', 'Parent', 'Student', 'Staff'] as SchoolAssignableRole[]
            ).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRoleSwitch(r)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                  role === r
                    ? 'border-[#0077F5] bg-[#0077F5]/10 text-[#0077F5]'
                    : 'border-[#D8E0EC] text-[#475569] hover:border-[#0077F5]/50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Ayesha Tariq"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Designation</label>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Login Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@alnoor.edu.pk"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Portal Password *</label>
            <div className="flex gap-2">
              <input
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} font-mono`}
              />
              <button
                type="button"
                onClick={() => setPassword(generateSecurePassword(role.slice(0, 3).toUpperCase()))}
                className="shrink-0 rounded-xl border border-[#D8E0EC] px-3 text-xs font-semibold text-[#12151C] hover:border-[#0077F5] cursor-pointer"
              >
                Generate
              </button>
            </div>
          </div>
          <div>
            <label className={labelClass}>Account Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Suspended')}
              className={inputClass}
            >
              <option value="Active">Active (Login Enabled)</option>
              <option value="Suspended">Suspended (Access Blocked)</option>
            </select>
          </div>
        </div>

        {/* Assigned Classes for Teacher */}
        {role === 'Teacher' && (
          <div className="rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] p-3.5">
            <p className="text-xs font-bold text-[#12151C]">Assigned Classes Scope</p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Teacher will ONLY see students, attendance, exams, homework, and reports for these classes.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {availableClasses.map((cls) => {
                const active = assignedClasses.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'border-[#0077F5] bg-[#0077F5] text-white'
                        : 'border-[#D8E0EC] bg-white text-[#475569]'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Linked Student(s) for Parent or Student Portal */}
        {(role === 'Parent' || role === 'Student') && students.length > 0 && (
          <div className="rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] p-3.5">
            <p className="text-xs font-bold text-[#12151C]">
              {role === 'Parent'
                ? 'Link Children (Multiple Children Supported)'
                : 'Link Student Admission Record'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 max-h-28 overflow-y-auto">
              {students.map((stu) => {
                const active = linkedStudentIds.includes(stu.id);
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() =>
                      role === 'Student'
                        ? setLinkedStudentIds([stu.id])
                        : toggleLinkedStudent(stu.id)
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'border-[#0077F5] bg-[#0077F5] text-white'
                        : 'border-[#D8E0EC] bg-white text-[#475569]'
                    }`}
                  >
                    {stu.name} ({stu.className})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Module-Wise Permissions Matrix (for ERP Staff roles) */}
        {(role === 'Teacher' || role === 'Accountant' || role === 'Receptionist') && (
          <div className="rounded-xl border border-[#E2E8F2] bg-[#F6F8FC] p-3.5">
            <p className="text-xs font-bold text-[#12151C]">Module-Wise Access Control</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {STAFF_ASSIGNABLE_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex items-center gap-2 text-xs font-medium text-[#12151C] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm)}
                    onChange={() => togglePerm(perm)}
                    className="h-3.5 w-3.5 accent-[#0077F5]"
                  />
                  <span className="truncate">{PERMISSION_LABELS[perm]?.label || perm}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={handleCopyCreds}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8E0EC] px-3.5 py-2 text-xs font-semibold text-[#12151C] hover:border-[#0077F5] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied Credentials' : 'Copy Login Details'}</span>
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              <span>{existing ? 'Update Access' : `Create ${role} Account`}</span>
            </button>
          </div>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 11. HOMEWORK / CLASSWORK ASSIGNMENT MODAL (STRICTLY SCOPED TO TEACHER ASSIGNED CLASSES) */
export const HomeworkFormModal: React.FC<{
  schoolId: string;
  assignedBy: string;
  assignedByEmail: string;
  allowedClasses: string[];
  isTeacher?: boolean;
  defaultSubject?: string;
  onClose: () => void;
  onSave: (hw: Omit<HomeworkAssignment, 'id' | 'createdAt'>) => void;
}> = ({
  schoolId,
  assignedBy,
  assignedByEmail,
  allowedClasses,
  isTeacher = false,
  defaultSubject = 'Mathematics',
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(defaultSubject);
  const [className, setClassName] = useState(allowedClasses[0] || '');
  const [section, setSection] = useState('A');
  const [dueDate, setDueDate] = useState('2026-12-05');
  const [description, setDescription] = useState('');

  const canSubmit = Boolean(title.trim() && subject.trim() && className);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({
      schoolId,
      title: title.trim(),
      subject: subject.trim(),
      className,
      section,
      description: description.trim() || 'Complete the assigned exercises neatly before the submission date.',
      dueDate,
      assignedBy,
      assignedByEmail,
      status: 'Active',
    });
  };

  return (
    <AdminModalShell
      badge={isTeacher ? 'Teacher Classwork Desk' : 'Academic Assignment'}
      icon={BookMarked}
      title="Assign Homework & Classwork"
      subtitle={
        isTeacher
          ? 'Publish homework or class assignments strictly to your assigned classes.'
          : 'Create a classwork or homework assignment for students and parents.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Assignment / Homework Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 4 Practice Worksheet (Q1–Q10)"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              Target Class *{isTeacher ? ' (Assigned Only)' : ''}
            </label>
            {allowedClasses.length === 0 ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                No assigned classes available
              </div>
            ) : (
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className={inputClass}
              >
                {allowedClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className={labelClass}>Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className={inputClass}
            >
              {['A', 'B', 'C', 'All'].map((sec) => (
                <option key={sec} value={sec}>
                  {sec === 'All' ? 'All Sections' : `Section ${sec}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Subject *</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Mathematics"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Submission Due Date *</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Instructions & Syllabus Reference</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specify textbook page numbers, exercise questions, or rubric instructions..."
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E5EAF2] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <BookMarked className="h-4 w-4" />
            <span>Assign Homework</span>
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};

/* 12. SCHOOL ADMIN TEACHER CLASS ACCESS & WEEKLY TIMETABLE MANAGER MODAL */
const SCHEDULE_PERIOD_TIMES: Record<number, string> = {
  1: '08:00 – 08:45',
  2: '08:45 – 09:30',
  3: '09:30 – 10:15',
  4: '10:30 – 11:15',
  5: '11:15 – 12:00',
  6: '12:00 – 12:45',
};

const SCHEDULE_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface TeacherScheduleTarget {
  teacherName: string;
  teacherEmail?: string;
  teacherPhone?: string;
  subject?: string;
  accountId?: string;
  teacherRecordId?: string;
  initialAssignedClasses: string[];
}

export const TeacherScheduleAccessModal: React.FC<{
  schoolId: string;
  target: TeacherScheduleTarget;
  availableClasses: string[];
  allSchoolSlots: TimetableSlot[];
  onClose: () => void;
  onSave: (payload: {
    assignedClasses: string[];
    slots: Omit<TimetableSlot, 'id'>[];
  }) => void;
}> = ({ schoolId, target, availableClasses, allSchoolSlots, onClose, onSave }) => {
  const normalizedTargetName = target.teacherName.trim().toLowerCase();

  const [assignedClasses, setAssignedClasses] = useState<string[]>(target.initialAssignedClasses);
  const [slots, setSlots] = useState<Omit<TimetableSlot, 'id'>[]>(() =>
    allSchoolSlots
      .filter((s) => s.teacherName.trim().toLowerCase() === normalizedTargetName)
      .map(({ id: _id, ...rest }) => rest)
  );

  const [day, setDay] = useState<WeekDay>('Mon');
  const [period, setPeriod] = useState<number>(1);
  const [className, setClassName] = useState<string>(
    target.initialAssignedClasses[0] || availableClasses[0] || 'Grade 9'
  );
  const [section, setSection] = useState<string>('A');
  const [subject, setSubject] = useState<string>(target.subject || 'Mathematics');
  const [room, setRoom] = useState<string>('Room 201');
  const [slotError, setSlotError] = useState<string | null>(null);

  const toggleClassAccess = (cls: string) => {
    setAssignedClasses((prev) => {
      const next = prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls];
      if (!prev.includes(cls) && !className) {
        setClassName(cls);
      }
      return next;
    });
  };

  const handleAddSlot = () => {
    setSlotError(null);
    if (!className || !subject.trim()) {
      setSlotError('Select a class and enter subject name before adding a period.');
      return;
    }

    // Check teacher double-booking in current draft
    const teacherSelfConflict = slots.find((s) => s.day === day && s.period === period);
    if (teacherSelfConflict) {
      setSlotError(
        `${target.teacherName} is already scheduled on ${day} Period ${period} (${teacherSelfConflict.className}-${teacherSelfConflict.section}).`
      );
      return;
    }

    // Check another teacher already teaching same class+section at same day+period
    const classConflict = allSchoolSlots.find(
      (s) =>
        s.teacherName.trim().toLowerCase() !== normalizedTargetName &&
        s.day === day &&
        s.period === period &&
        s.className === className &&
        s.section === section
    );
    if (classConflict) {
      setSlotError(
        `${className}-${section} already has ${classConflict.subject} with ${classConflict.teacherName} on ${day} Period ${period}.`
      );
      return;
    }

    // Automatically ensure the scheduled class is granted in teacher's Assigned Classes access
    if (!assignedClasses.includes(className)) {
      setAssignedClasses((prev) => [...prev, className]);
    }

    setSlots((prev) => [
      ...prev,
      {
        schoolId,
        className,
        section,
        day,
        period,
        timeRange: SCHEDULE_PERIOD_TIMES[period] || '08:00 – 08:45',
        subject: subject.trim(),
        teacherName: target.teacherName,
        room: room.trim() || 'Room 101',
      },
    ]);
  };

  const handleRemoveSlot = (index: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const sortedSlots = [...slots].sort((a, b) => {
    const dayDiff = SCHEDULE_DAYS.indexOf(a.day) - SCHEDULE_DAYS.indexOf(b.day);
    return dayDiff !== 0 ? dayDiff : a.period - b.period;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ assignedClasses, slots });
  };

  return (
    <AdminModalShell
      badge="School Admin · Faculty Assignment"
      icon={Clock}
      title={`Classes & Weekly Schedule — ${target.teacherName}`}
      subtitle="Assign which classes this teacher can access and schedule their exact weekly teaching periods."
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ModalSectionCard
          title="1. Teacher Class Access Scope"
          icon={BookOpen}
        >
          <p className="mb-3 text-xs text-[#64748B]">
            This teacher will ONLY view and manage Attendance, Students, Exams, Homework &amp; Report Cards for the classes selected below.
          </p>
          <div className="flex flex-wrap gap-2">
            {availableClasses.map((cls) => {
              const active = assignedClasses.includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClassAccess(cls)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0077F5] bg-[#0077F5] text-white shadow-sm'
                      : 'border-[#D8E0EC] bg-white text-[#475569] hover:border-[#0077F5]'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  <span>{cls}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-[#64748B]">
            Selected Access:{' '}
            <span className="font-bold text-[#12151C]">
              {assignedClasses.length > 0 ? assignedClasses.join(', ') : 'None (0 classes)'}
            </span>
          </p>
        </ModalSectionCard>

        <ModalSectionCard
          title="2. Weekly Class Timetable (Day, Period, Time & Room)"
          icon={Calendar}
        >
          <p className="mb-3 text-xs text-[#64748B]">
            Schedule exactly when this teacher teaches each class. Adding a class period automatically grants class access.
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className={labelClass}>Day</label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as WeekDay)}
                className={inputClass}
              >
                {SCHEDULE_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-2">
              <label className={labelClass}>Period & Time</label>
              <select
                value={period}
                onChange={(e) => setPeriod(Number(e.target.value))}
                className={`${inputClass} tabular-nums`}
              >
                {[1, 2, 3, 4, 5, 6].map((p) => (
                  <option key={p} value={p}>
                    P{p} ({SCHEDULE_PERIOD_TIMES[p]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Class</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className={inputClass}
              >
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Section</label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className={inputClass}
              >
                {['A', 'B', 'C'].map((s) => (
                  <option key={s} value={s}>
                    Sec {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Room</label>
              <input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Room 201"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-end gap-2.5">
            <div className="min-w-[200px] flex-1">
              <label className={labelClass}>Subject Name</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Mathematics"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={handleAddSlot}
              className="inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-[#12151C] px-4 text-xs font-semibold text-white hover:bg-[#1E2430] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Class Period</span>
            </button>
          </div>

          {slotError && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{slotError}</span>
            </div>
          )}

          {/* Teacher's Scheduled Slots Table */}
          <div className="mt-3.5 overflow-x-auto rounded-xl border border-[#E2E8F2] bg-white">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5EAF2] bg-[#F8FAFC] text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="px-3 py-2">Day</th>
                  <th className="px-3 py-2">Period & Time</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Room</th>
                  <th className="px-3 py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {sortedSlots.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-xs text-[#64748B]">
                      No weekly class periods scheduled yet for {target.teacherName}. Add a slot above.
                    </td>
                  </tr>
                ) : (
                  sortedSlots.map((slot, idx) => {
                    const realIdx = slots.findIndex(
                      (s) =>
                        s.day === slot.day &&
                        s.period === slot.period &&
                        s.className === slot.className &&
                        s.section === slot.section
                    );
                    return (
                      <tr key={`${slot.day}-${slot.period}-${slot.className}-${idx}`} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2 font-bold text-[#12151C]">{slot.day}</td>
                        <td className="px-3 py-2 tabular-nums text-[#334155]">
                          <span className="font-semibold text-[#0077F5]">P{slot.period}</span> · {slot.timeRange}
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#12151C]">
                          {slot.className} - {slot.section}
                        </td>
                        <td className="px-3 py-2 text-[#475569]">{slot.subject}</td>
                        <td className="px-3 py-2 text-[#64748B]">{slot.room}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(realIdx)}
                            className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Remove slot"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </ModalSectionCard>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAF2] pt-4">
          <p className="text-xs text-[#64748B]">
            Syncs live with <span className="font-semibold text-[#12151C]">{target.teacherName}</span>&apos;s Teacher Portal & Weekly Timetable.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8E0EC] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F6F8FC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0077F5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0065D1] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Save Class Access & Schedule</span>
            </button>
          </div>
        </div>
      </form>
    </AdminModalShell>
  );
};

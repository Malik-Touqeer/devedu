import ceoPortraitImg from '../assets/images/ceo_devnix_pro_portrait_1795842762605.jpg';
import {
  AcademicSession,
  ActivityLogEntry,
  AttendanceStatus,
  BackupSnapshot,
  ClassSectionRecord,
  DemoEnquiryRecord,
  DevNixCompanyProfile,
  ExamResultRecord,
  ExamScheduleRecord,
  ExpenseRecord,
  FeeRecord,
  FeeStructureItem,
  HomeworkAssignment,
  IncomeRecord,
  LoginHistoryEntry,
  PortalAccount,
  SchoolAnnouncement,
  SchoolBranding,
  SchoolPermissionKey,
  SchoolTenant,
  StaffMemberRecord,
  StudentRecord,
  SubjectRecord,
  SubscriptionInvoice,
  SubscriptionPlanTier,
  TeacherRecord,
  TimetableSlot,
} from '../types';

export const ALL_SCHOOL_PERMISSIONS: SchoolPermissionKey[] = [
  'branding',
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
  'staff-access',
  'security',
];

export const PERMISSION_LABELS: Record<
  SchoolPermissionKey,
  { label: string; description: string }
> = {
  branding: {
    label: 'School Profile & Branding',
    description: 'Logo, address, principal signature, stamp & settings',
  },
  academics: {
    label: 'Classes, Subjects & Sessions',
    description: 'Manage classes, sections, subjects, sessions & promotion',
  },
  students: {
    label: 'Admissions & Students',
    description: 'Admit, approve, edit, transfer, promote & bulk import students',
  },
  teachers: {
    label: 'Teachers & Staff',
    description: 'Faculty, non-teaching staff, staff attendance & salary slips',
  },
  attendance: {
    label: 'Student Attendance',
    description: 'Daily Present/Absent/Late/Leave register & reports',
  },
  exams: {
    label: 'Examinations & Results',
    description: 'Schedule exams, enter marks, rankings & report cards',
  },
  timetable: {
    label: 'Weekly Timetable',
    description: 'Class-wise & teacher-wise schedule with conflict checks',
  },
  fees: {
    label: 'Fee Structure & Collection',
    description: 'Fee types, vouchers, discounts, fines & payment receipts',
  },
  expenses: {
    label: 'Income & Expenses',
    description: 'Daily/monthly school income, expenses & net balance',
  },
  documents: {
    label: 'ID Cards, Certificates & PDFs',
    description: 'Generate branded ID cards, 5 certificates & PDF exports',
  },
  announcements: {
    label: 'Communication & Notices',
    description: 'Announcements, holiday alerts, fee reminders & channels',
  },
  reports: {
    label: 'Reports & Analytics',
    description: 'Student, academic, attendance & financial reports',
  },
  'staff-access': {
    label: 'Users & Role Access',
    description: 'Create accounts & assign module permissions',
  },
  security: {
    label: 'Audit Logs & Backup',
    description: 'Activity logs, login history & JSON backup/restore',
  },
};

export const PLAN_CATALOG: Record<
  SubscriptionPlanTier,
  {
    monthlyPKR: number;
    yearlyPKR: number;
    maxStudents: number;
    maxTeachers: number;
    maxStaff: number;
    maxUsers: number;
    label: string;
  }
> = {
  Basic: {
    monthlyPKR: 1999,
    yearlyPKR: 19990,
    maxStudents: 150,
    maxTeachers: 15,
    maxStaff: 10,
    maxUsers: 5,
    label: 'Basic (Up to 150 Students)',
  },
  Standard: {
    monthlyPKR: 3499,
    yearlyPKR: 34990,
    maxStudents: 400,
    maxTeachers: 40,
    maxStaff: 25,
    maxUsers: 15,
    label: 'Standard (Up to 400 Students)',
  },
  Premium: {
    monthlyPKR: 5999,
    yearlyPKR: 59990,
    maxStudents: 800,
    maxTeachers: 80,
    maxStaff: 50,
    maxUsers: 30,
    label: 'Premium (Up to 800 Students)',
  },
  Custom: {
    monthlyPKR: 9999,
    yearlyPKR: 99990,
    maxStudents: 1500,
    maxTeachers: 150,
    maxStaff: 100,
    maxUsers: 60,
    label: 'Custom Campus (1,500+ Students)',
  },
};

export const REVIEW_THUMBNAIL_PRESETS = [
  { label: 'Principal Interview · Lahore', src: '/src/assets/images/review_principal_lahore_1795693771845.jpg' },
  { label: 'Managing Director · Islamabad', src: '/src/assets/images/review_director_islamabad_1795693772083.jpg' },
  { label: 'Headmaster · Karachi', src: '/src/assets/images/review_principal_karachi_1795693772319.jpg' },
  { label: 'Academic Principal · Rawalpindi', src: '/src/assets/images/review_coordinator_rawalpindi_1795693774034.jpg' },
  { label: 'Campus Founder · Faisalabad', src: '/src/assets/images/review_founder_faisalabad_1795693779897.jpg' },
  { label: 'Senior Administrator · Multan', src: '/src/assets/images/review_principal_multan_1795693777167.jpg' },
];

export const BLOG_COVER_PRESETS = [
  { label: 'Digital School Administration', src: '/src/assets/images/blog_digital_school_admin_1795691881890.jpg' },
  { label: 'Fee Collection & Finance Desk', src: '/src/assets/images/blog_fee_management_1795691883641.jpg' },
  { label: 'Classroom Attendance & Academics', src: '/src/assets/images/blog_classroom_attendance_1795691883828.jpg' },
  { label: 'Multi-School SaaS Network', src: '/src/assets/images/blog_multi_school_saas_1795691884866.jpg' },
  { label: 'Modern School Campus', src: '/src/assets/images/hero_modern_school_1795618302746.jpg' },
  { label: 'Faculty Collaboration', src: '/src/assets/images/about_school_collaboration_1795618510134.jpg' },
];

// Production builds contain ZERO dummy/seed records; all operational data is stored in Supabase.
export const INITIAL_SCHOOLS: SchoolTenant[] = [];
export const INITIAL_BRANDINGS: Record<string, SchoolBranding> = {};
export const INITIAL_SESSIONS: AcademicSession[] = [];
export const INITIAL_SUBJECTS: SubjectRecord[] = [];
export const INITIAL_INVOICES: SubscriptionInvoice[] = [];
export const INITIAL_ACCOUNTS: PortalAccount[] = [];
export const INITIAL_STUDENTS: StudentRecord[] = [];
export const INITIAL_TEACHERS: TeacherRecord[] = [];
export const INITIAL_STAFF_MEMBERS: StaffMemberRecord[] = [];
export const INITIAL_ATTENDANCE: Record<string, AttendanceStatus> = {};
export const INITIAL_STAFF_ATTENDANCE: Record<string, AttendanceStatus> = {};
export const INITIAL_FEE_STRUCTURES: FeeStructureItem[] = [];
export const INITIAL_FEES: FeeRecord[] = [];
export const INITIAL_INCOMES: IncomeRecord[] = [];
export const INITIAL_EXPENSES: ExpenseRecord[] = [];
export const INITIAL_EXAM_SCHEDULES: ExamScheduleRecord[] = [];
export const INITIAL_EXAMS: ExamResultRecord[] = [];
export const INITIAL_CLASSES: ClassSectionRecord[] = [];
export const INITIAL_TIMETABLE: TimetableSlot[] = [];
export const INITIAL_HOMEWORK: HomeworkAssignment[] = [];
export const INITIAL_ANNOUNCEMENTS: SchoolAnnouncement[] = [];
export const INITIAL_DEMO_ENQUIRIES: DemoEnquiryRecord[] = [];
export const INITIAL_ACTIVITY_LOGS: ActivityLogEntry[] = [];
export const INITIAL_LOGIN_HISTORY: LoginHistoryEntry[] = [];
export const INITIAL_BACKUPS: BackupSnapshot[] = [];

export const MONTHLY_FEE_TREND: { month: string; collected: number; expenses: number; pending: number }[] = [];
export const WEEKLY_ATTENDANCE_TREND: { day: string; present: number; absent: number }[] = [];
export const PLATFORM_MRR_TREND: { month: string; mrr: number; schools: number }[] = [];

export const INITIAL_COMPANY_PROFILE: DevNixCompanyProfile = {
  companyName: 'DevNix Pro',
  tagline: 'Full-Stack Software Engineering, EdTech SaaS & Digital Transformation',
  heroSummary:
    'DevNix Pro is the parent technology company behind DevNixEdu — building high-reliability web platforms, mobile apps, enterprise school ERPs, UI/UX systems, SEO growth engines, and cloud solutions for institutions worldwide.',
  aboutStory:
    'Headquartered in Lahore and serving clients across Pakistan, the UAE, Saudi Arabia, the UK, and North America, DevNix Pro brings senior software architects, product designers, and growth engineers under one roof. From flagship education platforms like DevNixEdu to bespoke enterprise software, we focus on clean engineering, responsive support, and measurable business outcomes.',
  marketsServed: 'Pakistan · UAE · UK · Global',
  foundedYear: '2021',
  projectsDelivered: '140+ Projects',
  activeSchools: '50+ Campuses',
  websiteUrl: 'https://devnixpro.com',
  teamUrl: 'https://devnixpro.com/team',
  productUrl: 'https://devnixedu.com',
  email: 'info@devnixpro.com',
  supportEmail: 'support@devnixedu.com',
  phoneDisplay: '0320-0662211',
  whatsappIntl: '923200662211',
  address: 'Multan Road, Near Safari Garden, Abbasi Town, Lahore, Pakistan',
  businessHours: 'Mon – Sat · 9:00 AM – 6:00 PM (PKT)',
  ceoName: 'Usman Tariq',
  ceoTitle: 'Founder & Chief Executive Officer (CEO)',
  ceoPhotoUrl: ceoPortraitImg,
  ceoQuote:
    'Our mission at DevNix Pro is to give schools and growing businesses enterprise-grade software that feels effortless on day one and scales seamlessly for the next decade.',
  ceoBio:
    'Usman Tariq founded DevNix Pro to bridge the gap between world-class engineering standards and accessible SaaS solutions for educational institutions and modern enterprises. Under his leadership, DevNix Pro powers DevNixEdu across multi-campus schools while delivering custom web, mobile, cloud, and digital growth ecosystems globally.',
  ceoLinkedInUrl: 'https://www.linkedin.com/company/devnixpro',
  services: [
    {
      id: 'srv-web',
      title: 'Custom Web Development',
      category: 'Engineering',
      summary:
        'High-speed corporate websites, interactive portals, e-commerce platforms, and full-stack React, Next.js, and Node.js applications built for reliability and SEO.',
      deliverables: [
        'Custom React / Next.js & TypeScript Frontend',
        'Secure REST & GraphQL Backend Architecture',
        'Core Web Vitals & Technical SEO Optimization',
      ],
      url: 'https://devnixpro.com',
    },
    {
      id: 'srv-mobile',
      title: 'Mobile App Development (iOS & Android)',
      category: 'Engineering',
      summary:
        'Cross-platform Flutter and React Native mobile apps for parent-teacher communication, attendance alerts, fee payments, and consumer startups.',
      deliverables: [
        'iOS & Android Production Store Deployment',
        'Real-Time Push Notifications & Offline Sync',
        'Clean Role-Based Authentication & Biometrics',
      ],
      url: 'https://devnixpro.com',
    },
    {
      id: 'srv-erp',
      title: 'School ERP & Custom SaaS Platforms',
      category: 'Cloud & ERP',
      summary:
        'Multi-tenant SaaS products and enterprise resource planning suites tailored for schools, academies, colleges, healthcare clinics, and retail chains.',
      deliverables: [
        'Multi-Tenant Role & Permission Governance',
        'Automated Billing, Ledger & Print PDF Engines',
        'White-Label Custom Domain & Branding Support',
      ],
      url: 'https://devnixedu.com',
    },
    {
      id: 'srv-uiux',
      title: 'UI/UX Product & Brand Design',
      category: 'Design & Growth',
      summary:
        'Research-backed interface systems, Figma design systems, interactive prototypes, and executive brand identities that elevate trust and conversion.',
      deliverables: [
        'Complete Figma Design System & Component Kit',
        'User Journey Mapping & Interactive Prototypes',
        'Corporate Logo, Stationery & Social Brand Guidelines',
      ],
      url: 'https://devnixpro.com',
    },
    {
      id: 'srv-seo',
      title: 'Digital Marketing, SEO & Growth',
      category: 'Design & Growth',
      summary:
        'Full-funnel admission and lead-generation campaigns combining technical SEO, Google Ads, Meta campaigns, and conversion analytics.',
      deliverables: [
        'On-Page, Local & Technical SEO Audits',
        'Performance Paid Campaigns (Google, Meta & TikTok)',
        'Monthly Lead Attribution & Conversion Dashboards',
      ],
      url: 'https://devnixpro.com',
    },
    {
      id: 'srv-cloud',
      title: 'Cloud Infrastructure & Security',
      category: 'Cloud & ERP',
      summary:
        'Managed cloud deployments, automated backups, CI/CD pipelines, and practical workflow automation engineered for 99.9% uptime.',
      deliverables: [
        'AWS, Google Cloud & Managed VPS Architecture',
        'Automated Daily Backups & SSL Security Hardening',
        'Smart Document Workflows & Data Analytics Integration',
      ],
      url: 'https://devnixpro.com',
    },
  ],
  backlinks: [
    {
      id: 'bl-devnixpro',
      label: 'DevNix Pro Official Website',
      platform: 'Website',
      url: 'https://devnixpro.com',
      description: 'Explore our software engineering company, portfolio, and IT services.',
    },
    {
      id: 'bl-team',
      label: 'DevNix Pro Leadership & Team',
      platform: 'Team',
      url: 'https://devnixpro.com/team',
      description: 'Meet the founders, architects, designers, and engineers behind DevNixEdu.',
    },
    {
      id: 'bl-devnixedu',
      label: 'DevNixEdu Official Portal',
      platform: 'Product',
      url: 'https://devnixedu.com',
      description: 'Flagship multi-school SaaS ERP platform for campuses and academies.',
    },
    {
      id: 'bl-linkedin',
      label: 'DevNix Pro on LinkedIn',
      platform: 'LinkedIn',
      url: 'https://www.linkedin.com/company/devnixpro',
      description: 'Follow official company updates, engineering news, and partnerships.',
    },
    {
      id: 'bl-facebook',
      label: 'DevNixEdu Official Facebook',
      platform: 'Facebook',
      url: 'https://www.facebook.com/devnixedu',
      description: 'School management guides, product releases, and community highlights.',
    },
    {
      id: 'bl-instagram',
      label: 'DevNixEdu Official Instagram',
      platform: 'Instagram',
      url: 'https://www.instagram.com/devnixedu',
      description: 'Visual product showcases, school success stories, and reels.',
    },
    {
      id: 'bl-youtube',
      label: 'DevNixEdu Official YouTube',
      platform: 'YouTube',
      url: 'https://www.youtube.com/@devnixedu',
      description: 'Video walkthroughs, teacher tutorials, and admin training sessions.',
    },
    {
      id: 'bl-tiktok',
      label: 'DevNixEdu Official TikTok',
      platform: 'TikTok',
      url: 'https://www.tiktok.com/@devnixedu',
      description: 'Quick EdTech tips, campus digitalization clips, and updates.',
    },
  ],
};

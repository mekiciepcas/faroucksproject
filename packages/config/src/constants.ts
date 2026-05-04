/**
 * Domain constants shared across web, mobile, and api.
 */

export const SUPPORTED_LOCALES = ['fr', 'en', 'tr'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export const PROGRAMS = ['2iE', 'EIER-ESTHER'] as const;
export type Program = (typeof PROGRAMS)[number];

export const ROLES = ['MEMBER', 'VERIFIED', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const VISIBILITY = ['ALL', 'CONNECTIONS', 'HIDDEN'] as const;
export type Visibility = (typeof VISIBILITY)[number];

/** FSD §Screen 4 - Opportunities categories. */
export const OPPORTUNITY_TYPES = ['JOB', 'PROJECT', 'INTERNSHIP', 'PARTNERSHIP'] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

/** FSD §Screen 5 - Event types. */
export const EVENT_TYPES = ['AG', 'GALA', 'WEBINAR', 'LOCAL_MEETUP'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const PAYMENT_PROVIDERS = ['STRIPE', 'CINETPAY'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export const PAYMENT_PURPOSES = ['MEMBERSHIP', 'GALA', 'OTHER'] as const;
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const MENTORSHIP_STATUSES = ['REQUESTED', 'ACCEPTED', 'DECLINED', 'COMPLETED'] as const;
export type MentorshipStatus = (typeof MENTORSHIP_STATUSES)[number];

/** FSD §5.2 - performance budgets. */
export const PERF = {
  profilePhotoMaxBytes: 200 * 1024,
  postImageMaxBytes: 500 * 1024,
  pageLoadBudgetMs: 3000,
  uptimeTargetPct: 99.5,
} as const;

/** AppSetting keys - used to gate AG-dependent values. FSD §10. */
export const APP_SETTINGS_KEYS = {
  networkName: 'network_name',
  membershipFeeFcfa: 'membership_fee_fcfa',
  galaTicketFcfa: 'gala_ticket_fcfa',
  privacyPolicyUrl: 'privacy_policy_url',
  termsUrl: 'terms_url',
  agValidatedAt: 'ag_validated_at',
} as const;

/** FSD §9 - KPIs. */
export const KPI_TARGETS = {
  registeredMembers: { sixMonths: 150, twelveMonths: 400 },
  onlinePaymentRate: { sixMonths: 0.4, twelveMonths: 0.65 },
  profileCompletion: { sixMonths: 0.6, twelveMonths: 0.75 },
  monthlyActiveUsers: { sixMonths: 80, twelveMonths: 200 },
  jobPostings: { sixMonths: 10, twelveMonths: 30 },
  eventsManaged: { sixMonths: 2, twelveMonths: 6 },
  npsMin: { sixMonths: 40, twelveMonths: 60 },
} as const;

/** Common African + diaspora countries for filters; ISO-3166-1 alpha-2. */
export const COMMON_COUNTRIES = [
  'CI',
  'BF',
  'SN',
  'ML',
  'TG',
  'BJ',
  'NE',
  'CM',
  'GA',
  'CG',
  'CD',
  'GH',
  'NG',
  'MA',
  'TN',
  'DZ',
  'EG',
  'KE',
  'RW',
  'FR',
  'BE',
  'CH',
  'DE',
  'GB',
  'CA',
  'US',
] as const;

export const SECTORS = [
  'WATER_SANITATION',
  'ENERGY',
  'ENVIRONMENT',
  'CIVIL_ENGINEERING',
  'AGRICULTURE',
  'IT_DIGITAL',
  'CONSULTING',
  'GOVERNMENT',
  'NGO_DEVELOPMENT',
  'EDUCATION_RESEARCH',
  'OTHER',
] as const;
export type Sector = (typeof SECTORS)[number];

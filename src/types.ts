export type UserRole = 'user' | 'admin';

export type ItemCategory = string;

export type ReportType = 'lost' | 'found';

export type ReportStatus = 'pending' | 'matched' | 'resolved' | 'archived';

export type VerificationStatus = 'pending_review' | 'verified' | 'rejected';

export type MatchStatus = 'potential' | 'confirmed' | 'rejected' | 'resolved';

export type ClaimStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  department: string;
  avatarInitials: string;
  isDemo: boolean;
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  description: string;
  active: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface ItemReport {
  id: string;
  type: ReportType;
  title: string;
  description: string;
  category: ItemCategory;
  location: string;
  building: string;
  dateOccurred: string;
  colorBrand: string;
  identifyingMarks: string;
  contactPreference: string;
  imageUrl?: string;
  status: ReportStatus;
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  userId: string;
  reporterName: string;
  reporterEmail: string;
  isDemo: boolean;
  isMasked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MatchBreakdown {
  nameScore: number;
  descriptionScore: number;
  categoryScore: number;
  locationScore: number;
  dateScore: number;
}

export interface SmartMatch {
  id: string;
  lostReportId: string;
  foundReportId: string;
  similarityScore: number;
  breakdown: MatchBreakdown;
  reasons: string[];
  aiSummary: string;
  status: MatchStatus;
  engineSource: 'nlp-algorithm' | 'gemini-ai' | 'demo-seed';
  isDemo: boolean;
  createdAt: string;
  userConfirmationRequested?: boolean;
  userConfirmationNote?: string;
  requestedBy?: string;
  requestedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ItemClaim {
  id: string;
  foundReportId: string;
  lostReportId?: string;
  matchId?: string;
  claimantUserId: string;
  claimantName: string;
  claimantEmail: string;
  proofColorBrand: string;
  proofIdentifyingMarks: string;
  proofDescription: string;
  proofLocationDetails?: string;
  status: ClaimStatus;
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'match_found' | 'status_update' | 'admin_review' | 'claim_update' | 'system';
  relatedMatchId?: string;
  relatedReportId?: string;
  read: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetTitle: string;
  targetType: 'lost' | 'found' | 'match' | 'claim' | 'user' | 'category';
  isDemo: boolean;
  createdAt: string;
}

export interface PublicSummary {
  totalLost: number;
  totalFound: number;
  successfulMatches: number;
  pendingReports: number;
  recoveryRate: number;
  demoCount: number;
  userRecordCount: number;
}

export interface JavaSourceFile {
  id: string;
  title: string;
  fileName: string;
  relativePath: string;
  secondaryPath?: string;
  secondaryFileName?: string;
  language: 'java' | 'properties' | 'sql';
  group: string;
  explanation: string;
  code: string;
  secondaryCode?: string;
}

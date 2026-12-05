import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  ActivityLog,
  CategoryRecord,
  ClaimStatus,
  ItemClaim,
  ItemReport,
  NotificationItem,
  SmartMatch,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../src/types';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  sessions: Record<string, string>;
  reports: ItemReport[];
  matches: SmartMatch[];
  claims: ItemClaim[];
  notifications: NotificationItem[];
  activities: ActivityLog[];
  categories: CategoryRecord[];
  privateImageFiles: Record<string, string>;
}

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(SERVER_DIR, '..', 'data');
const PRIVATE_UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'tracegrid-db.json');

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function ensureUploadDir() {
  if (!fs.existsSync(PRIVATE_UPLOAD_DIR)) {
    fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
  }
}

export function savePrivateImageFromDataUrl(dataUrl: string): string {
  ensureUploadDir();
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('Invalid image upload format. Please upload a valid PNG, JPG, WEBP, or GIF image.');
  }
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_MIMES[mime];
  if (!ext) {
    throw new Error('Unsupported image type. Only JPG, PNG, WEBP, or GIF files are permitted.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
    throw new Error('Uploaded image must be non-empty and under 3 MB.');
  }
  const filename = `img-${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, filename);
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid image storage path.');
  }
  fs.writeFileSync(resolved, buffer);
  return filename;
}

export function resolvePrivateImagePath(filename: string): string | null {
  if (!filename) return null;
  const safeBase = path.basename(filename);
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, safeBase);
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'TG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildDefaultCategories(): CategoryRecord[] {
  const now = '2026-11-01T08:00:00.000Z';
  const defaults = [
    { name: 'Electronics', description: 'Laptops, mobile phones, headphones, chargers, and USB drives' },
    { name: 'Bags & Luggage', description: 'Backpacks, laptop sleeves, handbags, and sports bags' },
    { name: 'Keys & Wallets', description: 'Hostel/locker keys, keychains, wallets, and coin purses' },
    { name: 'Documents & IDs', description: 'College ID cards, library cards, admit cards, and certificates' },
    { name: 'Wearables & Jewelry', description: 'Watches, glasses, rings, and fitness bands' },
    { name: 'Academic Gear', description: 'Textbooks, lab coats, calculators, and project notebooks' },
    { name: 'Other', description: 'Water bottles, umbrellas, and miscellaneous personal belongings' },
  ];
  return defaults.map((d, i) => ({
    id: `cat-default-${i + 1}`,
    name: d.name,
    description: d.description,
    active: true,
    isDemo: true,
    createdAt: now,
  }));
}

export function buildDemoSeed(): Omit<DatabaseSchema, 'sessions' | 'privateImageFiles'> {
  const demoUsers: StoredUser[] = [
    {
      id: 'demo-user-maya',
      name: 'Maya Lin',
      email: 'maya.lin@campus.edu',
      passwordHash: hashPassword('UserDemo2026!'),
      role: 'user',
      active: true,
      department: 'Computer Science & Engineering',
      avatarInitials: 'ML',
      isDemo: true,
      createdAt: '2026-11-08T09:15:00.000Z',
    },
    {
      id: 'demo-user-marcus',
      name: 'Marcus Sterling',
      email: 'm.sterling@campus.edu',
      passwordHash: hashPassword('UserDemo2026!'),
      role: 'user',
      active: true,
      department: 'Electrical Engineering',
      avatarInitials: 'MS',
      isDemo: true,
      createdAt: '2026-11-10T14:20:00.000Z',
    },
    {
      id: 'demo-admin-vance',
      name: 'Elena Vance',
      email: 'admin.vance@campus.edu',
      passwordHash: hashPassword('AdminDemo2026!'),
      role: 'admin',
      active: true,
      department: 'Campus Safety & Security Operations',
      avatarInitials: 'EV',
      isDemo: true,
      createdAt: '2026-11-01T08:00:00.000Z',
    },
  ];

  const demoReports: ItemReport[] = [
    {
      id: 'rep-lost-101',
      type: 'lost',
      title: 'Dell Inspiron 14 Silver Laptop',
      description:
        'Silver 14-inch Dell laptop with USB-C port on the left side. Left on a study table near the window seats on the second floor.',
      category: 'Electronics',
      location: 'Central Library · 2nd Floor Study Table',
      building: 'Central Library',
      dateOccurred: '2026-11-18',
      colorBrand: 'Silver / Dell Inspiron 14',
      identifyingMarks: 'Small scratch near the left USB-C port',
      contactPreference: 'maya.lin@campus.edu',
      imageUrl: '/src/assets/images/item_laptop_silver_1795164042509.jpg',
      status: 'matched',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-18T11:30:00.000Z',
      userId: 'demo-user-maya',
      reporterName: 'Maya Lin',
      reporterEmail: 'maya.lin@campus.edu',
      isDemo: true,
      createdAt: '2026-11-18T16:40:00.000Z',
      updatedAt: '2026-11-19T10:15:00.000Z',
    },
    {
      id: 'rep-found-201',
      type: 'found',
      title: 'Silver 14-inch Dell Laptop',
      description:
        'Found an unattended silver Dell laptop on a wooden study desk on the 2nd floor of Central Library. Submitted to the library desk.',
      category: 'Electronics',
      location: 'Central Library · 2nd Floor Desk',
      building: 'Central Library',
      dateOccurred: '2026-11-18',
      colorBrand: 'Silver / Dell',
      identifyingMarks: 'Light scratch beside left USB-C port',
      contactPreference: 'security@campus.edu',
      imageUrl: '/src/assets/images/item_laptop_silver_1795164042509.jpg',
      status: 'matched',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-18T14:00:00.000Z',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-18T18:05:00.000Z',
      updatedAt: '2026-11-19T10:15:00.000Z',
    },
    {
      id: 'rep-lost-102',
      type: 'lost',
      title: 'Dark Blue College Backpack with Lab Notebook',
      description:
        'Dark blue college backpack with front zipper pocket. Contains a Java programming notebook and a scientific calculator.',
      category: 'Bags & Luggage',
      location: 'Engineering Complex · Outside Room 304',
      building: 'Engineering Complex',
      dateOccurred: '2026-11-17',
      colorBrand: 'Dark Blue / Wildcraft',
      identifyingMarks: 'Red keychain tag on the front zip pocket',
      contactPreference: 'm.sterling@campus.edu',
      imageUrl: '/src/assets/images/item_backpack_navy_1795164042668.jpg',
      status: 'matched',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-17T16:45:00.000Z',
      userId: 'demo-user-marcus',
      reporterName: 'Marcus Sterling',
      reporterEmail: 'm.sterling@campus.edu',
      isDemo: true,
      createdAt: '2026-11-17T15:20:00.000Z',
      updatedAt: '2026-11-18T09:10:00.000Z',
    },
    {
      id: 'rep-found-202',
      type: 'found',
      title: 'Blue College Backpack with Java Notebook',
      description:
        'Dark blue backpack found on a bench outside Room 304 in the Engineering Complex. Has an engineering notebook inside.',
      category: 'Bags & Luggage',
      location: 'Engineering Complex · Bench near Room 304',
      building: 'Engineering Complex',
      dateOccurred: '2026-11-17',
      colorBrand: 'Dark Blue / Wildcraft',
      identifyingMarks: 'Front zipper pocket with red keychain tag',
      contactPreference: 'security@campus.edu',
      imageUrl: '/src/assets/images/item_backpack_navy_1795164042668.jpg',
      status: 'matched',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-17T19:35:00.000Z',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-17T19:30:00.000Z',
      updatedAt: '2026-11-18T09:10:00.000Z',
    },
    {
      id: 'rep-lost-103',
      type: 'lost',
      title: 'Samsung Galaxy A54 Mobile Phone',
      description:
        'Black Samsung Galaxy A54 mobile phone in a matte black back cover. Lost near the college canteen seating area after lunch.',
      category: 'Electronics',
      location: 'Student Union · Canteen Table 4',
      building: 'Student Union',
      dateOccurred: '2026-11-19',
      colorBrand: 'Black / Samsung Galaxy A54',
      identifyingMarks: 'Small blue college sticker on the back cover',
      contactPreference: 'maya.lin@campus.edu',
      status: 'pending',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-19T12:15:00.000Z',
      userId: 'demo-user-maya',
      reporterName: 'Maya Lin',
      reporterEmail: 'maya.lin@campus.edu',
      isDemo: true,
      createdAt: '2026-11-19T11:00:00.000Z',
      updatedAt: '2026-11-19T11:00:00.000Z',
    },
    {
      id: 'rep-found-203',
      type: 'found',
      title: 'Black Samsung Mobile Phone with Cover',
      description:
        'Found a black Samsung Galaxy mobile phone inside a matte black protective cover near the Student Union canteen counter.',
      category: 'Electronics',
      location: 'Student Union · Canteen Counter',
      building: 'Student Union',
      dateOccurred: '2026-11-19',
      colorBrand: 'Black / Samsung',
      identifyingMarks: 'Blue sticker on back case; locked screen',
      contactPreference: 'security@campus.edu',
      status: 'pending',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-19T13:15:00.000Z',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-19T13:15:00.000Z',
      updatedAt: '2026-11-19T13:15:00.000Z',
    },
    {
      id: 'rep-lost-104',
      type: 'lost',
      title: 'Brown Leather Wallet & Hostel Room Key',
      description:
        'Brown leather wallet with embossed initials A.K., college bus pass, and a metal keychain holding a brass hostel room key.',
      category: 'Keys & Wallets',
      location: 'Student Union · West Courtyard',
      building: 'Student Union',
      dateOccurred: '2026-11-14',
      colorBrand: 'Brown Leather / Initials A.K.',
      identifyingMarks: 'Initials A.K. on front corner; steel keyring with brass key',
      contactPreference: 'm.sterling@campus.edu',
      imageUrl: '/src/assets/images/item_wallet_leather_1795164043012.jpg',
      status: 'resolved',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-14T11:30:00.000Z',
      userId: 'demo-user-marcus',
      reporterName: 'Marcus Sterling',
      reporterEmail: 'm.sterling@campus.edu',
      isDemo: true,
      createdAt: '2026-11-14T10:15:00.000Z',
      updatedAt: '2026-11-15T16:00:00.000Z',
    },
    {
      id: 'rep-found-204',
      type: 'found',
      title: 'Brown Leather Wallet with Keychain & Key',
      description:
        'Found a brown leather wallet marked A.K. attached to a metal keyring and brass hostel key near the Student Union benches.',
      category: 'Keys & Wallets',
      location: 'Student Union · Courtyard Benches',
      building: 'Student Union',
      dateOccurred: '2026-11-14',
      colorBrand: 'Brown Leather',
      identifyingMarks: 'A.K. initials stamped; single brass room key attached',
      contactPreference: 'security@campus.edu',
      imageUrl: '/src/assets/images/item_wallet_leather_1795164043012.jpg',
      status: 'resolved',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-14T12:30:00.000Z',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-14T12:30:00.000Z',
      updatedAt: '2026-11-15T16:00:00.000Z',
    },
    {
      id: 'rep-lost-105',
      type: 'lost',
      title: 'College Student ID Card & Blue Lanyard',
      description:
        'Engineering college student ID card inside a clear plastic holder with a navy blue neck lanyard. Dropped near the Computer Lab.',
      category: 'Documents & IDs',
      location: 'Engineering Complex · CS Lab 2',
      building: 'Engineering Complex',
      dateOccurred: '2026-11-19',
      colorBrand: 'Blue Lanyard / College ID',
      identifyingMarks: 'Roll number ending in 4829 printed on card',
      contactPreference: 'maya.lin@campus.edu',
      status: 'pending',
      verificationStatus: 'pending_review',
      userId: 'demo-user-maya',
      reporterName: 'Maya Lin',
      reporterEmail: 'maya.lin@campus.edu',
      isDemo: true,
      createdAt: '2026-11-19T17:10:00.000Z',
      updatedAt: '2026-11-19T17:10:00.000Z',
    },
    {
      id: 'rep-found-205',
      type: 'found',
      title: 'Data Structures and Algorithms Java Textbook',
      description:
        'Found a blue Data Structures and Algorithms textbook with handwritten class notes inside Lecture Hall 101 after the morning lecture.',
      category: 'Academic Gear',
      location: 'Science Pavilion · Lecture Hall 101',
      building: 'Science Pavilion',
      dateOccurred: '2026-11-16',
      colorBrand: 'Blue Cover / Pearson Book',
      identifyingMarks: 'Name written in pencil inside first page',
      contactPreference: 'security@campus.edu',
      status: 'pending',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-16T18:45:00.000Z',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-16T18:45:00.000Z',
      updatedAt: '2026-11-16T18:45:00.000Z',
    },
    {
      id: 'rep-lost-106',
      type: 'lost',
      title: 'Hostel Room Keys on Silver Keychain (Room B-204)',
      description:
        'Set of two silver and brass hostel room keys with a small blue plastic tag marked B-204, lost near the parking stand.',
      category: 'Keys & Wallets',
      location: 'North Transit Plaza · Cycle Stand',
      building: 'North Transit Plaza',
      dateOccurred: '2026-11-18',
      colorBrand: 'Silver & Brass Keys / Blue Tag',
      identifyingMarks: 'Blue plastic tag labeled B-204',
      contactPreference: 'm.sterling@campus.edu',
      status: 'pending',
      verificationStatus: 'verified',
      verifiedBy: 'Elena Vance',
      verifiedAt: '2026-11-17T16:45:00.000Z',
      userId: 'demo-user-marcus',
      reporterName: 'Marcus Sterling',
      reporterEmail: 'm.sterling@campus.edu',
      isDemo: true,
      createdAt: '2026-11-18T11:20:00.000Z',
      updatedAt: '2026-11-18T11:20:00.000Z',
    },
    {
      id: 'rep-found-206',
      type: 'found',
      title: 'Black Wireless Headphones with Carrying Case',
      description:
        'Matte black over-ear wireless headphones inside a dark grey hard carrying case found on a desk in Innovation Hub Seminar Room B.',
      category: 'Electronics',
      location: 'Innovation Hub · Seminar Room B',
      building: 'Innovation Hub',
      dateOccurred: '2026-11-19',
      colorBrand: 'Matte Black / Sony',
      identifyingMarks: 'Dark grey zip case with USB charging cable inside',
      contactPreference: 'security@campus.edu',
      imageUrl: '/src/assets/images/item_headphones_black_1795164042554.jpg',
      status: 'pending',
      verificationStatus: 'pending_review',
      userId: 'demo-admin-vance',
      reporterName: 'Elena Vance',
      reporterEmail: 'admin.vance@campus.edu',
      isDemo: true,
      createdAt: '2026-11-19T15:10:00.000Z',
      updatedAt: '2026-11-19T15:10:00.000Z',
    },
  ];

  const demoMatches: SmartMatch[] = [
    {
      id: 'match-demo-1',
      lostReportId: 'rep-lost-101',
      foundReportId: 'rep-found-201',
      similarityScore: 96,
      breakdown: {
        nameScore: 95,
        descriptionScore: 97,
        categoryScore: 100,
        locationScore: 94,
        dateScore: 100,
      },
      reasons: [
        'Both reports describe a silver 14-inch Dell laptop',
        'Scratch near the left USB-C port matches both descriptions',
        'Both lost and found on the 2nd floor of Central Library',
        'Same category (Electronics) and same date (2026-11-18)',
      ],
      aiSummary:
        'Strong match based on laptop model, USB-C port scratch, and Central Library 2nd floor location.',
      status: 'confirmed',
      engineSource: 'demo-seed',
      isDemo: true,
      createdAt: '2026-11-18T18:20:00.000Z',
      reviewedBy: 'Elena Vance',
      reviewedAt: '2026-11-19T10:15:00.000Z',
    },
    {
      id: 'match-demo-2',
      lostReportId: 'rep-lost-102',
      foundReportId: 'rep-found-202',
      similarityScore: 93,
      breakdown: {
        nameScore: 92,
        descriptionScore: 94,
        categoryScore: 100,
        locationScore: 96,
        dateScore: 100,
      },
      reasons: [
        'Both describe a dark blue Wildcraft college backpack',
        'Found bag contains a Java notebook and has a red keychain tag',
        'Both reported near Room 304 in the Engineering Complex on the same day',
      ],
      aiSummary:
        'Good match based on bag color, brand, red keychain tag, and Engineering Complex Room 304 location.',
      status: 'potential',
      engineSource: 'demo-seed',
      isDemo: true,
      createdAt: '2026-11-17T19:45:00.000Z',
    },
    {
      id: 'match-demo-3',
      lostReportId: 'rep-lost-103',
      foundReportId: 'rep-found-203',
      similarityScore: 92,
      breakdown: {
        nameScore: 90,
        descriptionScore: 93,
        categoryScore: 100,
        locationScore: 92,
        dateScore: 100,
      },
      reasons: [
        'Both entries describe a black Samsung mobile phone with a matte black cover',
        'Blue sticker on the back cover is mentioned in both reports',
        'Both lost and found at the Student Union canteen on 2026-11-19',
      ],
      aiSummary:
        'High similarity match for Samsung phone inside the Student Union canteen; ready for owner check.',
      status: 'potential',
      engineSource: 'demo-seed',
      isDemo: true,
      createdAt: '2026-11-19T13:25:00.000Z',
    },
    {
      id: 'match-demo-4',
      lostReportId: 'rep-lost-104',
      foundReportId: 'rep-found-204',
      similarityScore: 98,
      breakdown: {
        nameScore: 96,
        descriptionScore: 99,
        categoryScore: 100,
        locationScore: 97,
        dateScore: 100,
      },
      reasons: [
        'Initials A.K. on the brown leather wallet match both reports',
        'Attached brass hostel room key and steel keyring match',
        'Same location (Student Union) and same date (2026-11-14)',
      ],
      aiSummary:
        'Confirmed match and returned to owner after checking initials and key details.',
      status: 'resolved',
      engineSource: 'demo-seed',
      isDemo: true,
      createdAt: '2026-11-14T12:45:00.000Z',
      reviewedBy: 'Elena Vance',
      reviewedAt: '2026-11-15T16:00:00.000Z',
    },
  ];

  const demoNotifications: NotificationItem[] = [
    {
      id: 'notif-demo-1',
      userId: 'demo-user-maya',
      title: 'Possible Match Found (92%): Samsung Galaxy A54 Mobile Phone',
      message:
        'A black Samsung mobile phone found at the Student Union canteen matches your lost phone report.',
      category: 'match_found',
      relatedMatchId: 'match-demo-3',
      relatedReportId: 'rep-lost-103',
      read: false,
      isDemo: true,
      createdAt: '2026-11-19T13:25:00.000Z',
    },
    {
      id: 'notif-demo-2',
      userId: 'demo-user-maya',
      title: 'Laptop Match Confirmed by Admin',
      message:
        'Elena Vance confirmed the 96% match for your Dell Inspiron 14 Silver Laptop. You can collect it from the Central Library desk.',
      category: 'status_update',
      relatedMatchId: 'match-demo-1',
      relatedReportId: 'rep-lost-101',
      read: false,
      isDemo: true,
      createdAt: '2026-11-19T10:16:00.000Z',
    },
    {
      id: 'notif-demo-3',
      userId: 'demo-user-marcus',
      title: '93% Match Found: Dark Blue College Backpack',
      message:
        'Matching system paired your lost backpack report near Engineering Room 304 with a found item. Submit ownership proof to claim.',
      category: 'match_found',
      relatedMatchId: 'match-demo-2',
      relatedReportId: 'rep-lost-102',
      read: false,
      isDemo: true,
      createdAt: '2026-11-17T19:46:00.000Z',
    },
  ];

  const demoClaims: ItemClaim[] = [
    {
      id: 'claim-demo-1',
      foundReportId: 'rep-found-201',
      lostReportId: 'rep-lost-101',
      matchId: 'match-demo-1',
      claimantUserId: 'demo-user-maya',
      claimantName: 'Maya Lin',
      claimantEmail: 'maya.lin@campus.edu',
      proofColorBrand: 'Silver / Dell Inspiron 14',
      proofIdentifyingMarks: 'Small scratch near the left USB-C port',
      proofDescription:
        'Left on the 2nd floor window study table; wallpaper shows CS project UML diagram.',
      proofLocationDetails: 'Central Library 2nd Floor Study Table',
      status: 'approved',
      adminNotes: 'Verified USB-C port scratch and laptop details against custody item.',
      reviewedBy: 'Elena Vance',
      reviewedAt: '2026-11-19T10:15:00.000Z',
      isDemo: true,
      createdAt: '2026-11-18T19:00:00.000Z',
      updatedAt: '2026-11-19T10:15:00.000Z',
    },
    {
      id: 'claim-demo-2',
      foundReportId: 'rep-found-203',
      lostReportId: 'rep-lost-103',
      matchId: 'match-demo-3',
      claimantUserId: 'demo-user-maya',
      claimantName: 'Maya Lin',
      claimantEmail: 'maya.lin@campus.edu',
      proofColorBrand: 'Black / Samsung Galaxy A54',
      proofIdentifyingMarks: 'Small blue college sticker on the matte black back cover',
      proofDescription:
        'Lost near Canteen Table 4 right after lunch; lock screen displays a dark blue grid.',
      proofLocationDetails: 'Student Union Canteen Table 4',
      status: 'pending',
      isDemo: true,
      createdAt: '2026-11-19T14:05:00.000Z',
      updatedAt: '2026-11-19T14:05:00.000Z',
    },
  ];

  const demoActivities: ActivityLog[] = [
    {
      id: 'act-demo-1',
      actorName: 'Maya Lin',
      actorRole: 'user',
      action: 'Submitted lost item report',
      targetTitle: 'College Student ID Card & Blue Lanyard',
      targetType: 'lost',
      isDemo: true,
      createdAt: '2026-11-19T17:10:00.000Z',
    },
    {
      id: 'act-demo-2',
      actorName: 'Elena Vance',
      actorRole: 'admin',
      action: 'Added found item report',
      targetTitle: 'Black Wireless Headphones with Carrying Case',
      targetType: 'found',
      isDemo: true,
      createdAt: '2026-11-19T15:10:00.000Z',
    },
    {
      id: 'act-demo-3',
      actorName: 'Elena Vance',
      actorRole: 'admin',
      action: 'Approved ownership claim (96% match)',
      targetTitle: 'Dell Inspiron 14 Silver Laptop',
      targetType: 'claim',
      isDemo: true,
      createdAt: '2026-11-19T10:15:00.000Z',
    },
    {
      id: 'act-demo-4',
      actorName: 'Marcus Sterling',
      actorRole: 'user',
      action: 'Item returned to owner',
      targetTitle: 'Brown Leather Wallet & Hostel Room Key',
      targetType: 'match',
      isDemo: true,
      createdAt: '2026-11-15T16:00:00.000Z',
    },
  ];

  return {
    users: demoUsers,
    reports: demoReports,
    matches: demoMatches,
    claims: demoClaims,
    notifications: demoNotifications,
    activities: demoActivities,
    categories: buildDefaultCategories(),
  };
}

class PersistentStore {
  private data: DatabaseSchema;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    ensureUploadDir();
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        const seed = buildDemoSeed();
        this.data = {
          users: (parsed.users ?? []).map((u) => ({
            ...u,
            active: u.active ?? true,
          })),
          sessions: parsed.sessions ?? {},
          reports: (parsed.reports ?? []).map((r) => ({
            ...r,
            verificationStatus: r.verificationStatus ?? 'verified',
          })),
          matches: parsed.matches ?? [],
          claims: parsed.claims ?? seed.claims,
          notifications: parsed.notifications ?? [],
          activities: parsed.activities ?? [],
          categories:
            parsed.categories && parsed.categories.length > 0
              ? parsed.categories
              : buildDefaultCategories(),
          privateImageFiles: parsed.privateImageFiles ?? {},
        };
        // Migrate any legacy inline data URL images to protected disk storage
        let migrated = false;
        for (const r of this.data.reports) {
          if (r.imageUrl && r.imageUrl.startsWith('data:image/')) {
            try {
              const filename = savePrivateImageFromDataUrl(r.imageUrl);
              this.data.privateImageFiles[r.id] = filename;
              r.imageUrl = `/api/reports/${r.id}/image`;
              migrated = true;
            } catch {
              r.imageUrl = undefined;
              migrated = true;
            }
          }
        }
        if (!parsed.claims || migrated) {
          this.save();
        }
      } catch {
        this.data = { ...buildDemoSeed(), sessions: {}, privateImageFiles: {} };
        this.save();
      }
    } else {
      this.data = { ...buildDemoSeed(), sessions: {}, privateImageFiles: {} };
      this.save();
    }
  }

  private save() {
    fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  getState(): DatabaseSchema {
    return this.data;
  }

  sanitizeUser(user: StoredUser): UserProfile {
    const { passwordHash: _ignored, ...profile } = user;
    return profile;
  }

  createSession(userId: string): string {
    const token = crypto.randomBytes(24).toString('hex');
    this.data.sessions[token] = userId;
    this.save();
    return token;
  }

  getUserByToken(token: string | undefined): StoredUser | undefined {
    if (!token) return undefined;
    const userId = this.data.sessions[token];
    if (!userId) return undefined;
    return this.data.users.find((u) => u.id === userId);
  }

  deleteSession(token: string) {
    delete this.data.sessions[token];
    this.save();
  }

  findUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === normalized);
  }

  createUser(params: {
    name: string;
    email: string;
    password: string;
    department: string;
    role: UserRole;
  }): StoredUser {
    const user: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      passwordHash: hashPassword(params.password),
      role: params.role,
      active: true,
      department: params.department.trim() || 'General Campus',
      avatarInitials: getInitials(params.name),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    this.data.users.unshift(user);
    this.addActivity({
      actorName: user.name,
      actorRole: user.role,
      action: 'Registered new account',
      targetTitle: `${user.role === 'admin' ? 'Admin' : 'User'} · ${user.department}`,
      targetType: 'user',
      isDemo: false,
    });
    this.save();
    return user;
  }

  updateUserRole(userId: string, role: UserRole, actorName = 'Administrator'): UserProfile | null {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    user.role = role;
    this.addActivity({
      actorName,
      actorRole: 'admin',
      action: `Changed account role to ${role}`,
      targetTitle: `${user.name} (${user.email})`,
      targetType: 'user',
      isDemo: user.isDemo,
    });
    this.save();
    return this.sanitizeUser(user);
  }

  updateUserStatus(userId: string, active: boolean, actorName = 'Administrator'): UserProfile | null {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    user.active = active;
    if (!active) {
      for (const [token, uid] of Object.entries(this.data.sessions)) {
        if (uid === userId) delete this.data.sessions[token];
      }
    }
    this.addActivity({
      actorName,
      actorRole: 'admin',
      action: active ? 'Activated user account' : 'Deactivated user account',
      targetTitle: `${user.name} (${user.email})`,
      targetType: 'user',
      isDemo: user.isDemo,
    });
    this.save();
    return this.sanitizeUser(user);
  }

  updateUserProfile(
    userId: string,
    patch: { name?: string; department?: string; password?: string }
  ): UserProfile | null {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    if (patch.name?.trim()) {
      user.name = patch.name.trim();
      user.avatarInitials = getInitials(user.name);
    }
    if (patch.department?.trim()) {
      user.department = patch.department.trim();
    }
    if (patch.password && patch.password.length >= 6) {
      user.passwordHash = hashPassword(patch.password);
    }
    this.addActivity({
      actorName: user.name,
      actorRole: user.role,
      action: 'Updated profile details',
      targetTitle: user.department,
      targetType: 'user',
      isDemo: user.isDemo,
    });
    this.save();
    return this.sanitizeUser(user);
  }

  addReport(report: Omit<ItemReport, 'id' | 'createdAt' | 'updatedAt'>): ItemReport {
    const now = new Date().toISOString();
    const id = `rep-${report.type}-${crypto.randomUUID().slice(0, 6)}`;
    let storedImageUrl = report.imageUrl;
    if (storedImageUrl && storedImageUrl.startsWith('data:image/')) {
      const filename = savePrivateImageFromDataUrl(storedImageUrl);
      this.data.privateImageFiles[id] = filename;
      storedImageUrl = `/api/reports/${id}/image`;
    }
    const record: ItemReport = {
      ...report,
      imageUrl: storedImageUrl,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.data.reports.unshift(record);
    this.addActivity({
      actorName: record.reporterName,
      actorRole: 'user',
      action: record.type === 'lost' ? 'Reported lost item' : 'Reported found item',
      targetTitle: record.title,
      targetType: record.type,
      isDemo: record.isDemo,
    });
    this.save();
    return record;
  }

  updateReport(id: string, patch: Partial<ItemReport>): ItemReport | null {
    const idx = this.data.reports.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const current = this.data.reports[idx];
    const nextPatch = { ...patch };
    if (nextPatch.imageUrl && nextPatch.imageUrl.startsWith('data:image/')) {
      const oldFile = this.data.privateImageFiles[id];
      const oldPath = oldFile ? resolvePrivateImagePath(oldFile) : null;
      if (oldPath) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // ignore cleanup failure
        }
      }
      const filename = savePrivateImageFromDataUrl(nextPatch.imageUrl);
      this.data.privateImageFiles[id] = filename;
      nextPatch.imageUrl = `/api/reports/${id}/image`;
    }
    const updated: ItemReport = {
      ...current,
      ...nextPatch,
      id: current.id,
      userId: current.userId,
      isDemo: current.isDemo,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };
    this.data.reports[idx] = updated;
    this.save();
    return updated;
  }

  deleteReport(id: string): boolean {
    const existing = this.data.reports.find((r) => r.id === id);
    if (!existing) return false;
    const oldFile = this.data.privateImageFiles[id];
    const oldPath = oldFile ? resolvePrivateImagePath(oldFile) : null;
    if (oldPath) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // ignore cleanup failure
      }
    }
    delete this.data.privateImageFiles[id];
    this.data.reports = this.data.reports.filter((r) => r.id !== id);
    this.data.matches = this.data.matches.filter(
      (m) => m.lostReportId !== id && m.foundReportId !== id
    );
    this.data.claims = this.data.claims.filter(
      (c) => c.lostReportId !== id && c.foundReportId !== id
    );
    this.save();
    return true;
  }

  getPrivateImageFilePath(reportId: string): string | null {
    const filename = this.data.privateImageFiles[reportId];
    if (!filename) return null;
    return resolvePrivateImagePath(filename);
  }

  verifyReport(
    id: string,
    verificationStatus: VerificationStatus,
    reviewerName: string,
    rejectionReason?: string
  ): ItemReport | null {
    const report = this.data.reports.find((r) => r.id === id);
    if (!report) return null;
    report.verificationStatus = verificationStatus;
    report.verifiedBy = reviewerName;
    report.verifiedAt = new Date().toISOString();
    report.updatedAt = new Date().toISOString();
    if (verificationStatus === 'rejected') {
      report.rejectionReason = rejectionReason?.trim() || 'Report did not meet verification criteria.';
      report.status = 'archived';
    } else {
      report.rejectionReason = undefined;
      if (report.status === 'archived') report.status = 'pending';
    }

    this.addNotification({
      userId: report.userId,
      title:
        verificationStatus === 'verified'
          ? `Report Verified: ${report.title}`
          : `Report Rejected: ${report.title}`,
      message:
        verificationStatus === 'verified'
          ? `${reviewerName} verified your ${report.type} item report. It is now live for matching.`
          : `${reviewerName} rejected your ${report.type} report. Reason: ${report.rejectionReason}`,
      category: 'status_update',
      relatedReportId: report.id,
      read: false,
      isDemo: report.isDemo,
    });

    this.addActivity({
      actorName: reviewerName,
      actorRole: 'admin',
      action:
        verificationStatus === 'verified'
          ? `Verified ${report.type} report`
          : `Rejected ${report.type} report`,
      targetTitle: report.title,
      targetType: report.type,
      isDemo: report.isDemo,
    });

    this.save();
    return report;
  }

  upsertMatch(match: Omit<SmartMatch, 'id' | 'createdAt'>): SmartMatch {
    const existing = this.data.matches.find(
      (m) =>
        m.lostReportId === match.lostReportId && m.foundReportId === match.foundReportId
    );
    if (existing) {
      const preservedStatus =
        existing.status !== 'potential' ? existing.status : match.status;
      Object.assign(existing, match, {
        status: preservedStatus,
        reviewedBy: existing.reviewedBy,
        reviewedAt: existing.reviewedAt,
        userConfirmationRequested: existing.userConfirmationRequested,
        userConfirmationNote: existing.userConfirmationNote,
        requestedBy: existing.requestedBy,
        requestedAt: existing.requestedAt,
      });
      this.save();
      return existing;
    }
    const created: SmartMatch = {
      ...match,
      id: `match-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.matches.unshift(created);
    this.save();
    return created;
  }

  requestMatchConfirmation(
    id: string,
    requesterName: string,
    note?: string
  ): SmartMatch | null {
    const match = this.data.matches.find((m) => m.id === id);
    if (!match) return null;
    match.userConfirmationRequested = true;
    match.userConfirmationNote =
      note?.trim() || 'User requested administrator verification and item handover review.';
    match.requestedBy = requesterName;
    match.requestedAt = new Date().toISOString();

    const lost = this.data.reports.find((r) => r.id === match.lostReportId);
    const admins = this.data.users.filter((u) => u.role === 'admin' && u.active);
    for (const admin of admins) {
      this.addNotification({
        userId: admin.id,
        title: `Match Confirmation Request: ${lost?.title ?? match.id}`,
        message: `${requesterName} requested admin approval for ${match.similarityScore}% match (${match.id}).`,
        category: 'admin_review',
        relatedMatchId: match.id,
        relatedReportId: lost?.id,
        read: false,
        isDemo: match.isDemo,
      });
    }

    this.addActivity({
      actorName: requesterName,
      actorRole: 'user',
      action: `Requested match confirmation (${match.similarityScore}%)`,
      targetTitle: lost?.title ?? match.id,
      targetType: 'match',
      isDemo: match.isDemo,
    });

    this.save();
    return match;
  }

  updateMatchStatus(
    id: string,
    status: SmartMatch['status'],
    reviewerName: string
  ): SmartMatch | null {
    const match = this.data.matches.find((m) => m.id === id);
    if (!match) return null;
    match.status = status;
    match.reviewedBy = reviewerName;
    match.reviewedAt = new Date().toISOString();

    const lost = this.data.reports.find((r) => r.id === match.lostReportId);
    const found = this.data.reports.find((r) => r.id === match.foundReportId);

    if (status === 'confirmed') {
      if (lost) lost.status = 'matched';
      if (found) found.status = 'matched';
    } else if (status === 'resolved') {
      if (lost) lost.status = 'resolved';
      if (found) found.status = 'resolved';
    }

    if (lost) {
      this.addNotification({
        userId: lost.userId,
        title: `Match ${status === 'resolved' ? 'Resolved' : status === 'confirmed' ? 'Confirmed' : 'Updated'}: ${lost.title}`,
        message: `${reviewerName} marked the ${match.similarityScore}% AI match as ${status}.`,
        category: 'status_update',
        relatedMatchId: match.id,
        relatedReportId: lost.id,
        read: false,
        isDemo: match.isDemo,
      });
    }

    this.addActivity({
      actorName: reviewerName,
      actorRole: 'admin',
      action: `${status.charAt(0).toUpperCase() + status.slice(1)} ${match.similarityScore}% match`,
      targetTitle: lost?.title ?? 'Matched item',
      targetType: 'match',
      isDemo: match.isDemo,
    });

    this.save();
    return match;
  }

  addNotification(notif: Omit<NotificationItem, 'id' | 'createdAt'>): NotificationItem {
    const item: NotificationItem = {
      ...notif,
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.notifications.unshift(item);
    this.save();
    return item;
  }

  markNotificationRead(id: string): boolean {
    const notif = this.data.notifications.find((n) => n.id === id);
    if (!notif) return false;
    notif.read = true;
    this.save();
    return true;
  }

  markAllNotificationsRead(userId: string, role: UserRole) {
    this.data.notifications.forEach((n) => {
      if (role === 'admin' || n.userId === userId || n.userId === 'all') {
        n.read = true;
      }
    });
    this.save();
  }

  deleteNotification(id: string): boolean {
    const len = this.data.notifications.length;
    this.data.notifications = this.data.notifications.filter((n) => n.id !== id);
    if (this.data.notifications.length !== len) {
      this.save();
      return true;
    }
    return false;
  }

  addActivity(act: Omit<ActivityLog, 'id' | 'createdAt'>) {
    this.data.activities.unshift({
      ...act,
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    });
    if (this.data.activities.length > 60) {
      this.data.activities = this.data.activities.slice(0, 60);
    }
  }

  addCategory(params: { name: string; description: string }, actorName: string): CategoryRecord {
    const cat: CategoryRecord = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name: params.name.trim(),
      description: params.description.trim() || 'Custom item category',
      active: true,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    this.data.categories.push(cat);
    this.addActivity({
      actorName,
      actorRole: 'admin',
      action: 'Added category',
      targetTitle: cat.name,
      targetType: 'category',
      isDemo: false,
    });
    this.save();
    return cat;
  }

  updateCategory(
    id: string,
    patch: { name?: string; description?: string; active?: boolean },
    actorName: string
  ): CategoryRecord | null {
    const cat = this.data.categories.find((c) => c.id === id);
    if (!cat) return null;
    const prevName = cat.name;
    if (patch.name?.trim()) {
      cat.name = patch.name.trim();
      if (prevName !== cat.name) {
        this.data.reports.forEach((r) => {
          if (r.category === prevName) r.category = cat.name;
        });
      }
    }
    if (patch.description !== undefined) cat.description = patch.description.trim();
    if (patch.active !== undefined) cat.active = patch.active;
    this.addActivity({
      actorName,
      actorRole: 'admin',
      action: 'Updated category',
      targetTitle: cat.name,
      targetType: 'category',
      isDemo: cat.isDemo,
    });
    this.save();
    return cat;
  }

  deleteCategory(id: string, actorName: string): boolean {
    const cat = this.data.categories.find((c) => c.id === id);
    if (!cat) return false;
    this.data.categories = this.data.categories.filter((c) => c.id !== id);
    this.addActivity({
      actorName,
      actorRole: 'admin',
      action: 'Deleted category',
      targetTitle: cat.name,
      targetType: 'category',
      isDemo: cat.isDemo,
    });
    this.save();
    return true;
  }

  createClaim(params: {
    foundReportId: string;
    lostReportId?: string;
    matchId?: string;
    claimant: StoredUser;
    proofColorBrand: string;
    proofIdentifyingMarks: string;
    proofDescription: string;
    proofLocationDetails?: string;
  }): ItemClaim {
    const now = new Date().toISOString();
    const foundReport = this.data.reports.find((r) => r.id === params.foundReportId);
    const claim: ItemClaim = {
      id: `claim-${crypto.randomUUID().slice(0, 8)}`,
      foundReportId: params.foundReportId,
      lostReportId: params.lostReportId,
      matchId: params.matchId,
      claimantUserId: params.claimant.id,
      claimantName: params.claimant.name,
      claimantEmail: params.claimant.email,
      proofColorBrand: params.proofColorBrand.trim(),
      proofIdentifyingMarks: params.proofIdentifyingMarks.trim(),
      proofDescription: params.proofDescription.trim(),
      proofLocationDetails: params.proofLocationDetails?.trim() || undefined,
      status: 'pending',
      isDemo: Boolean(foundReport?.isDemo && params.claimant.isDemo),
      createdAt: now,
      updatedAt: now,
    };

    this.data.claims.unshift(claim);

    if (params.matchId) {
      const match = this.data.matches.find((m) => m.id === params.matchId);
      if (match) {
        match.userConfirmationRequested = true;
        match.userConfirmationNote = `${params.proofColorBrand.trim()} — ${params.proofIdentifyingMarks.trim()}`;
        match.requestedBy = params.claimant.name;
        match.requestedAt = now;
      }
    }

    const admins = this.data.users.filter((u) => u.role === 'admin' && u.active);
    for (const admin of admins) {
      this.addNotification({
        userId: admin.id,
        title: `New Ownership Claim (${claim.id})`,
        message: `${params.claimant.name} submitted ownership proof for ${foundReport?.category ?? 'Found'} item in ${foundReport?.building ?? 'Campus'}.`,
        category: 'admin_review',
        relatedMatchId: params.matchId,
        relatedReportId: params.foundReportId,
        read: false,
        isDemo: claim.isDemo,
      });
    }

    this.addActivity({
      actorName: params.claimant.name,
      actorRole: params.claimant.role,
      action: 'Submitted ownership claim',
      targetTitle: `${foundReport?.category ?? 'Found'} item (${foundReport?.building ?? claim.foundReportId})`,
      targetType: 'claim',
      isDemo: claim.isDemo,
    });

    this.save();
    return claim;
  }

  verifyClaim(
    claimId: string,
    status: Extract<ClaimStatus, 'approved' | 'rejected'>,
    reviewerName: string,
    adminNotes?: string
  ): ItemClaim | null {
    const claim = this.data.claims.find((c) => c.id === claimId);
    if (!claim) return null;

    const now = new Date().toISOString();
    claim.status = status;
    claim.reviewedBy = reviewerName;
    claim.reviewedAt = now;
    claim.updatedAt = now;
    claim.adminNotes =
      adminNotes?.trim() ||
      (status === 'approved'
        ? 'Ownership proof matched custody item. Ready for collection at Campus Security Desk.'
        : 'Submitted details did not match the custody item record.');

    const foundReport = this.data.reports.find((r) => r.id === claim.foundReportId);
    const lostReport = claim.lostReportId
      ? this.data.reports.find((r) => r.id === claim.lostReportId)
      : undefined;

    if (status === 'approved') {
      if (foundReport) foundReport.status = 'matched';
      if (lostReport) lostReport.status = 'matched';
      if (claim.matchId) {
        const match = this.data.matches.find((m) => m.id === claim.matchId);
        if (match) {
          match.status = 'confirmed';
          match.reviewedBy = reviewerName;
          match.reviewedAt = now;
        }
      }
    }

    this.addNotification({
      userId: claim.claimantUserId,
      title:
        status === 'approved'
          ? `Ownership Claim Approved: ${lostReport?.title ?? foundReport?.category ?? 'Found Item'}`
          : `Ownership Claim Rejected: ${lostReport?.title ?? foundReport?.category ?? 'Found Item'}`,
      message:
        status === 'approved'
          ? `${reviewerName} approved your ownership claim. ${claim.adminNotes}`
          : `${reviewerName} rejected your ownership claim. ${claim.adminNotes}`,
      category: 'claim_update',
      relatedMatchId: claim.matchId,
      relatedReportId: claim.lostReportId ?? claim.foundReportId,
      read: false,
      isDemo: claim.isDemo,
    });

    this.addActivity({
      actorName: reviewerName,
      actorRole: 'admin',
      action: status === 'approved' ? 'Approved ownership claim' : 'Rejected ownership claim',
      targetTitle: `${claim.claimantName} → ${foundReport?.title ?? claim.foundReportId}`,
      targetType: 'claim',
      isDemo: claim.isDemo,
    });

    this.save();
    return claim;
  }

  clearDemoData(currentUserId?: string) {
    this.data.reports = this.data.reports.filter((r) => !r.isDemo);
    this.data.matches = this.data.matches.filter((m) => !m.isDemo);
    this.data.claims = this.data.claims.filter((c) => !c.isDemo);
    this.data.notifications = this.data.notifications.filter((n) => !n.isDemo);
    this.data.activities = this.data.activities.filter((a) => !a.isDemo);
    this.data.users = this.data.users.filter((u) => !u.isDemo || u.id === currentUserId);
    this.save();
  }

  restoreDemoData() {
    const seed = buildDemoSeed();
    const existingUserIds = new Set(this.data.users.map((u) => u.id));
    for (const u of seed.users) {
      if (!existingUserIds.has(u.id)) this.data.users.push(u);
    }
    const existingReportIds = new Set(this.data.reports.map((r) => r.id));
    for (const r of seed.reports) {
      if (!existingReportIds.has(r.id)) this.data.reports.push(r);
    }
    const existingMatchIds = new Set(this.data.matches.map((m) => m.id));
    for (const m of seed.matches) {
      if (!existingMatchIds.has(m.id)) this.data.matches.push(m);
    }
    const existingClaimIds = new Set(this.data.claims.map((c) => c.id));
    for (const c of seed.claims) {
      if (!existingClaimIds.has(c.id)) this.data.claims.push(c);
    }
    const existingNotifIds = new Set(this.data.notifications.map((n) => n.id));
    for (const n of seed.notifications) {
      if (!existingNotifIds.has(n.id)) this.data.notifications.push(n);
    }
    const existingActIds = new Set(this.data.activities.map((a) => a.id));
    for (const a of seed.activities) {
      if (!existingActIds.has(a.id)) this.data.activities.push(a);
    }
    const existingCatIds = new Set(this.data.categories.map((c) => c.id));
    for (const c of seed.categories) {
      if (!existingCatIds.has(c.id)) this.data.categories.push(c);
    }
    this.save();
  }
}

export const store = new PersistentStore();

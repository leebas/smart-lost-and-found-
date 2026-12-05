import {
  ArrowDown,
  ArrowRight,
  Bell,
  Cpu,
  Database,
  FileCode2,
  FolderKanban,
  Layers,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AppRoute } from '../components/AppShell';

interface AboutProjectPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutProjectPage({ onNavigate }: AboutProjectPageProps) {
  const modules = [
    {
      title: '1. User Registration & Login Module',
      icon: UserCheck,
      description:
        'Allows students, staff, and administrators to register accounts, sign in with encrypted passwords, and access role-based features.',
    },
    {
      title: '2. Lost Item Reporting Module',
      icon: FolderKanban,
      description:
        'Lets users submit lost item details such as item name, category, location, building, date lost, identifying marks, and an optional photo.',
    },
    {
      title: '3. Found Item Reporting Module',
      icon: FolderKanban,
      description:
        'Allows finders or security staff to log found items with custody location, date found, description, and photographs.',
    },
    {
      title: '4. Smart Matching Algorithm Module',
      icon: Cpu,
      description:
        'Compares lost and found items using weighted scoring across Item Name (28%), Description (30%), Category (16%), Location (16%), and Date (10%).',
    },
    {
      title: '5. Notifications Module',
      icon: Bell,
      description:
        'Automatically sends alerts to users when a high-similarity match is detected or when an administrator updates a match status.',
    },
    {
      title: '6. Admin Dashboard & Analytics Module',
      icon: ShieldCheck,
      description:
        'Enables administrators to verify matches, mark items as returned, manage user roles, view statistics, and export CSV reports.',
    },
  ];

  const technologies = [
    { layer: 'Backend Framework', stack: 'Java 17, Spring Boot 3, Spring MVC, REST APIs' },
    { layer: 'ORM & Persistence', stack: 'Spring Data JPA, Hibernate ORM' },
    { layer: 'Database Storage', stack: 'MySQL 8 (Relational Schema with Foreign Keys)' },
    { layer: 'Frontend Interface', stack: 'HTML5, CSS3, JavaScript, Bootstrap 5 / React & Tailwind CSS' },
    { layer: 'Matching Logic', stack: 'Jaccard Token Overlap, Levenshtein Edit Distance, Cosine Similarity' },
    { layer: 'Security & Uploads', stack: 'BCrypt Password Hashing, Token Authentication, Multipart File Upload' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Project Title */}
      <section className="bg-[#0f2557] text-white rounded-lg p-6 sm:p-8 space-y-2">
        <p className="text-xs font-medium text-slate-300 uppercase tracking-wider">
          Final-Year Engineering Project Information
        </p>
        <h2 className="text-2xl font-bold leading-snug">
          Smart Lost and Found Matching System Using Artificial Intelligence
        </h2>
        <p className="text-sm text-slate-200 max-w-3xl leading-relaxed">
          A campus lost-and-found portal designed to replace manual notice boards and paper
          registers with centralized reporting, automated similarity matching, and verified handover tracking.
        </p>
      </section>

      {/* Problem Statement & Objective */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Problem Statement</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            In college campuses, lost items such as student ID cards, textbooks, wallets,
            keys, backpacks, and mobile phones are usually handled through notice boards,
            WhatsApp groups, or paper logbooks at security desks. Because descriptions are
            unstructured and scattered across buildings, owners rarely find matching found
            reports in time.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Project Objective</h3>
          <ul className="text-sm text-slate-600 space-y-2 list-disc pl-4 leading-relaxed">
            <li>Provide one central portal for reporting lost and found campus items.</li>
            <li>Compare lost and found entries automatically and calculate a match percentage.</li>
            <li>Explain why two items matched using clear, transparent scoring factors.</li>
            <li>Notify item owners promptly and track verified handovers through an admin workflow.</li>
          </ul>
        </section>
      </div>

      {/* Technologies Used */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Technologies Used</h3>
          <button
            type="button"
            onClick={() => onNavigate('java-source')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2557] hover:underline"
          >
            <FileCode2 className="w-4 h-4" />
            View Java Source Code
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-3 px-6 w-56">System Layer</th>
                <th className="py-3 px-6">Tools &amp; Technologies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {technologies.map((row) => (
                <tr key={row.layer}>
                  <td className="py-3 px-6 font-semibold text-slate-900">{row.layer}</td>
                  <td className="py-3 px-6 text-slate-600">{row.stack}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modules */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">System Modules</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-[#0f2557] shrink-0" />
                  <h4 className="text-sm font-semibold text-slate-900">{mod.title}</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{mod.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* System Architecture */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0f2557]" />
          <h3 className="text-base font-bold text-slate-900">System Architecture</h3>
        </div>
        <p className="text-xs text-slate-600">
          Layered Spring Boot MVC architecture separating presentation, REST controllers, business &amp; matching services, JPA repositories, and MySQL storage.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-9 gap-3 items-center text-center">
          <div className="md:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-xs font-bold text-[#0f2557]">Presentation Layer</p>
            <p className="text-[11px] text-slate-600">
              Web UI Forms, Search, Dashboard &amp; Reports
            </p>
          </div>

          <div className="flex justify-center">
            <ArrowRight className="hidden md:block w-4 h-4 text-slate-400" />
            <ArrowDown className="md:hidden w-4 h-4 text-slate-400" />
          </div>

          <div className="md:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-xs font-bold text-[#0f2557]">Controller Layer</p>
            <p className="text-[11px] text-slate-600">
              UserController, LostItemController, FoundItemController, MatchingController, AdminController
            </p>
          </div>

          <div className="flex justify-center">
            <ArrowRight className="hidden md:block w-4 h-4 text-slate-400" />
            <ArrowDown className="md:hidden w-4 h-4 text-slate-400" />
          </div>

          <div className="md:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-xs font-bold text-[#0f2557]">Service &amp; Matching</p>
            <p className="text-[11px] text-slate-600">
              UserService, LostItemService, FoundItemService, MatchingService
            </p>
          </div>

          <div className="md:col-span-9 flex justify-center py-1">
            <ArrowDown className="w-4 h-4 text-slate-400" />
          </div>

          <div className="md:col-span-4 md:col-start-2 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <p className="text-xs font-bold text-[#0f2557]">Spring Data JPA Layer</p>
            <p className="text-[11px] text-slate-600">
              User, LostItem, FoundItem &amp; SmartMatch Entities + JPA Repositories
            </p>
          </div>

          <div className="flex justify-center">
            <ArrowRight className="hidden md:block w-4 h-4 text-slate-400" />
            <ArrowDown className="md:hidden w-4 h-4 text-slate-400" />
          </div>

          <div className="md:col-span-3 p-4 bg-[#0f2557] text-white rounded-lg space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              <p className="text-xs font-bold">MySQL Database</p>
            </div>
            <p className="text-[11px] text-slate-300">
              users, lost_items, found_items, smart_matches, notifications
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

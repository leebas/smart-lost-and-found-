import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { api } from '../api/client';
import type { JavaSourceFile } from '../types';

const JAVA_KEYWORDS = new Set([
  'package',
  'import',
  'public',
  'private',
  'protected',
  'class',
  'interface',
  'enum',
  'record',
  'extends',
  'implements',
  'return',
  'if',
  'else',
  'for',
  'while',
  'new',
  'void',
  'boolean',
  'int',
  'long',
  'double',
  'float',
  'final',
  'static',
  'try',
  'catch',
  'throw',
  'throws',
  'null',
  'true',
  'false',
  'this',
  'super',
  'var',
  'continue',
  'break',
]);

const SQL_KEYWORDS = new Set([
  'CREATE',
  'DATABASE',
  'IF',
  'NOT',
  'EXISTS',
  'USE',
  'TABLE',
  'PRIMARY',
  'KEY',
  'AUTO_INCREMENT',
  'NULL',
  'DEFAULT',
  'UNIQUE',
  'ENUM',
  'BOOLEAN',
  'INT',
  'BIGINT',
  'VARCHAR',
  'TEXT',
  'DATE',
  'DATETIME',
  'CURRENT_TIMESTAMP',
  'ON',
  'UPDATE',
  'DELETE',
  'CASCADE',
  'CONSTRAINT',
  'FOREIGN',
  'REFERENCES',
  'CHARACTER',
  'SET',
  'COLLATE',
]);

function highlightJavaLine(line: string): ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }

  // Split around strings, annotations, words, numbers
  const tokenRegex = /("(?:\\.|[^"\\])*"|@[A-Za-z_][A-Za-z0-9_]*|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('"')) {
      parts.push(
        <span key={keyIdx++} className="text-emerald-300">
          {token}
        </span>
      );
    } else if (token.startsWith('@')) {
      parts.push(
        <span key={keyIdx++} className="text-amber-300">
          {token}
        </span>
      );
    } else if (/^\d+$/.test(token)) {
      parts.push(
        <span key={keyIdx++} className="text-sky-300">
          {token}
        </span>
      );
    } else if (JAVA_KEYWORDS.has(token)) {
      parts.push(
        <span key={keyIdx++} className="text-sky-400 font-semibold">
          {token}
        </span>
      );
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      parts.push(
        <span key={keyIdx++} className="text-teal-200">
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts.length > 0 ? parts : ' ';
}

function highlightSqlLine(line: string): ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith('--')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }
  const tokenRegex = /('(?:\\.|[^'\\])*'|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+\b)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("'")) {
      parts.push(
        <span key={keyIdx++} className="text-emerald-300">
          {token}
        </span>
      );
    } else if (/^\d+$/.test(token)) {
      parts.push(
        <span key={keyIdx++} className="text-sky-300">
          {token}
        </span>
      );
    } else if (SQL_KEYWORDS.has(token.toUpperCase())) {
      parts.push(
        <span key={keyIdx++} className="text-sky-400 font-semibold">
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts.length > 0 ? parts : ' ';
}

function highlightPropertiesLine(line: string): ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith('#')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }
  const eqIdx = line.indexOf('=');
  if (eqIdx === -1) return line || ' ';
  const key = line.slice(0, eqIdx);
  const val = line.slice(eqIdx + 1);
  return (
    <>
      <span className="text-sky-300 font-medium">{key}</span>
      <span className="text-slate-400">=</span>
      <span className="text-emerald-300">{val}</span>
    </>
  );
}

export function JavaSourcePage() {
  const [files, setFiles] = useState<JavaSourceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('MainApplication.java');
  const [showSecondarySql, setShowSecondarySql] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getJavaSources()
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0) {
          setSelectedId(res.files[0].id);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not load Java source files.');
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.fileName.toLowerCase().includes(q) ||
        f.group.toLowerCase().includes(q) ||
        f.explanation.toLowerCase().includes(q)
    );
  }, [files, search]);

  const activeFile = useMemo(() => {
    return (
      files.find((f) => f.id === selectedId) ??
      filteredFiles[0] ??
      files[0] ??
      null
    );
  }, [files, filteredFiles, selectedId]);

  const displayedCode =
    activeFile && showSecondarySql && activeFile.secondaryCode
      ? activeFile.secondaryCode
      : activeFile?.code ?? '';

  const displayedFileName =
    activeFile && showSecondarySql && activeFile.secondaryFileName
      ? activeFile.secondaryFileName
      : activeFile?.fileName ?? '';

  const displayedPath =
    activeFile && showSecondarySql && activeFile.secondaryPath
      ? activeFile.secondaryPath
      : activeFile?.relativePath ?? '';

  const displayedLang: 'java' | 'properties' | 'sql' =
    activeFile && showSecondarySql && activeFile.secondaryCode
      ? displayedFileName.endsWith('.sql')
        ? 'sql'
        : 'java'
      : activeFile?.language ?? 'java';

  const handleSelectFile = (id: string) => {
    setSelectedId(id);
    setShowSecondarySql(false);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!displayedCode) return;
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    if (!displayedCode || !displayedFileName) return;
    const blob = new Blob([displayedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = displayedFileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const lines = useMemo(() => displayedCode.split('\n'), [displayedCode]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-sm text-slate-600">Loading Java Spring Boot source files...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="bg-red-50 border border-red-200 rounded-lg p-6 text-sm text-red-700"
      >
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Java Spring Boot Source Code
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Browse the complete Java 17, Spring Boot, Spring Data JPA, and MySQL backend files used in this project.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 whitespace-nowrap">
          {files.length} Source Sections · Java 17 + MySQL
        </div>
      </div>

      {/* Two-Column Code Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left File List + Search */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 bg-slate-50">
            <label htmlFor="java-class-search" className="sr-only">
              Search Java class or file
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="java-class-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Java class (e.g. MatchingService)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
            {filteredFiles.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs text-slate-500">No Java classes match "{search}".</p>
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-xs font-semibold text-[#0f2557] hover:underline"
                >
                  Clear search
                </button>
              </div>
            ) : (
              filteredFiles.map((file, idx) => {
                const isSelected = activeFile?.id === file.id;
                const displayNumber = files.findIndex((f) => f.id === file.id) + 1;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => handleSelectFile(file.id)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#0f2557] text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums pt-0.5 shrink-0 ${
                        isSelected ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {String(displayNumber || idx + 1).padStart(2, '0')}.
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {file.title}
                      </p>
                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {file.group}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Code Viewer */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {activeFile && (
            <>
              {/* Explanation + Actions Bar */}
              <div className="p-5 border-b border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <FileCode2 className="w-4 h-4 text-[#0f2557] shrink-0" />
                      <span className="font-mono truncate">{displayedPath}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {activeFile.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Code
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Code
                    </button>
                  </div>
                </div>

                {/* Short File Explanation */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900">Purpose: </strong>
                  {activeFile.explanation}
                </div>

                {/* Optional toggle for Database Configuration (DatabaseConfig.java vs schema.sql) */}
                {activeFile.secondaryCode && (
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded w-fit">
                    <button
                      type="button"
                      onClick={() => {
                        setShowSecondarySql(false);
                        setCopied(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                        !showSecondarySql
                          ? 'bg-white text-[#0f2557] border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {activeFile.fileName}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSecondarySql(true);
                        setCopied(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                        showSecondarySql
                          ? 'bg-white text-[#0f2557] border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {activeFile.secondaryFileName}
                    </button>
                  </div>
                )}
              </div>

              {/* Syntax-Highlighted Source Viewer */}
              <div className="bg-[#0b1733] text-slate-100 overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full border-collapse font-mono text-xs leading-5">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-white/5">
                        <td className="select-none text-right text-slate-500 px-3 py-0.5 w-12 border-r border-white/10 align-top tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-0.5 whitespace-pre align-top">
                          {displayedLang === 'java'
                            ? highlightJavaLine(line)
                            : displayedLang === 'sql'
                            ? highlightSqlLine(line)
                            : highlightPropertiesLine(line)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  FileText,
  KeyRound,
  Laptop,
  Lock,
  Package,
  Watch,
} from 'lucide-react';
import { getStoredToken } from '../api/client';
import type { ItemCategory } from '../types';

interface ItemMediaProps {
  imageUrl?: string;
  title: string;
  category: ItemCategory;
  masked?: boolean;
  className?: string;
}

function getCategoryIcon(category: ItemCategory) {
  switch (category) {
    case 'Electronics':
      return Laptop;
    case 'Bags & Luggage':
      return Briefcase;
    case 'Keys & Wallets':
      return KeyRound;
    case 'Documents & IDs':
      return FileText;
    case 'Wearables & Jewelry':
      return Watch;
    case 'Academic Gear':
      return BookOpen;
    default:
      return Package;
  }
}

export function ItemMedia({
  imageUrl,
  title,
  category,
  masked = false,
  className = '',
}: ItemMediaProps) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(undefined);
  const Icon = getCategoryIcon(category);

  useEffect(() => {
    setFailed(false);

    if (masked || !imageUrl) {
      setResolvedSrc(undefined);
      return;
    }

    if (!imageUrl.startsWith('/api/')) {
      setResolvedSrc(imageUrl);
      return;
    }

    let revoked = false;
    let objectUrl: string | null = null;
    const controller = new AbortController();
    const token = getStoredToken();

    fetch(imageUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Image request failed (${res.status})`);
        }
        return res.blob();
      })
      .then((blob) => {
        if (revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      })
      .catch((err) => {
        if (!revoked && err?.name !== 'AbortError') {
          setFailed(true);
        }
      });

    return () => {
      revoked = true;
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageUrl, masked]);

  if (masked) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-600 border border-slate-200 ${className}`}
        aria-label={`Protected ${category} item`}
      >
        <div className="w-9 h-9 rounded bg-white border border-slate-200 flex items-center justify-center text-[#0f2557] mb-1.5">
          <Lock className="w-4 h-4" />
        </div>
        <span className="text-[11px] font-medium text-slate-600 px-2 text-center line-clamp-1">
          Photo Hidden
        </span>
      </div>
    );
  }

  if (!imageUrl || failed || (imageUrl.startsWith('/api/') && !resolvedSrc)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-600 border border-slate-200 ${className}`}
        aria-label={`${title} (${category})`}
      >
        <div className="w-9 h-9 rounded bg-white border border-slate-200 flex items-center justify-center text-[#0f2557] mb-1.5">
          <Icon className="w-4 h-4" />
        </div>
        <span className="text-[11px] font-medium text-slate-600 px-2 text-center line-clamp-1">
          {category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-slate-100 border border-slate-200 ${className}`}
    />
  );
}

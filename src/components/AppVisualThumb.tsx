import { useState } from 'react';
import { Code2, FileBox, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import type { AppCategory } from '../types/store';

interface AppVisualThumbProps {
  name: string;
  fileName: string;
  category: AppCategory;
  imageUrl?: string;
}

function getExtensionLabel(fileName: string): string {
  const parts = fileName.split('.');
  if (parts.length < 2) return 'BIN';
  return parts[parts.length - 1].slice(0, 5).toUpperCase();
}

function CategoryGlyph({ category }: { category: AppCategory }) {
  switch (category) {
    case 'Security':
      return <ShieldCheck className="w-7 h-7 text-[#1D4ED8]" strokeWidth={1.6} />;
    case 'Developer Tools':
      return <Terminal className="w-7 h-7 text-[#111315]" strokeWidth={1.6} />;
    case 'Productivity':
      return <Code2 className="w-7 h-7 text-[#111315]" strokeWidth={1.6} />;
    case 'Utilities':
      return <Wrench className="w-7 h-7 text-[#111315]" strokeWidth={1.6} />;
    default:
      return <FileBox className="w-7 h-7 text-[#111315]" strokeWidth={1.6} />;
  }
}

export function AppVisualThumb({
  name,
  fileName,
  category,
  imageUrl,
}: AppVisualThumbProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const ext = getExtensionLabel(fileName);

  if (imageUrl && !imgFailed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEFEA] border-b border-black/8">
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEFEA] border-b border-black/8 flex flex-col justify-between p-5 select-none">
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`grid-${ext}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(17,19,21,0.12)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${ext})`} />
      </svg>

      <div className="relative flex items-center justify-between">
        <div className="w-11 h-11 rounded-md bg-white border border-black/10 flex items-center justify-center">
          <CategoryGlyph category={category} />
        </div>
        <span className="font-mono text-xs font-medium text-[#4B5563] tracking-wide">
          .{ext}
        </span>
      </div>

      <div className="relative">
        <div className="font-mono text-[11px] text-[#6B7280] truncate">
          {fileName}
        </div>
        <div className="mt-1 h-[2px] w-10 bg-[#1D4ED8]" />
      </div>
    </div>
  );
}

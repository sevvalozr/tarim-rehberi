import React from 'react';
import { Download, Printer } from 'lucide-react';
import { FieldScene } from './FieldScene';

interface OverviewHeroProps {
  fieldName: string;
  place: string;
  summary: string;
  printing: boolean;
  onPrint: () => void;
  onExport: () => void;
}

export const OverviewHero: React.FC<OverviewHeroProps> = ({
  fieldName,
  place,
  summary,
  printing,
  onPrint,
  onExport,
}) => (
  <section className="relative mb-4 overflow-hidden rounded-3xl shadow-sm">
    <FieldScene />
    <div className="relative flex min-h-[400px] flex-col justify-between gap-32 p-5 sm:min-h-[380px] sm:p-8">
      <div className="max-w-md">
        <p className="text-base font-medium text-agro-900 dark:text-agro-100">{fieldName}</p>
        <h2 className="mt-1 text-3xl font-bold leading-[1.05] text-agro-950 dark:text-white sm:text-[2.75rem]">
          {place}
        </h2>
        <p className="mt-3 text-base text-agro-950 dark:text-agro-50">{summary}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPrint}
          disabled={printing}
          className="flex min-h-[48px] items-center gap-2 rounded-xl bg-wheat-400 px-4 py-2 text-sm font-semibold text-agro-950 shadow-md transition-colors hover:bg-wheat-300"
        >
          <Printer className="h-5 w-5" />
          Raporu Yazdır / PDF
        </button>
        <button
          type="button"
          onClick={onExport}
          className="flex min-h-[48px] items-center gap-2 rounded-xl bg-agro-950 px-4 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-agro-900"
        >
          <Download className="h-5 w-5" />
          Karar Raporu İndir (JSON)
        </button>
      </div>
    </div>
  </section>
);

'use client';

import dynamic from 'next/dynamic';

const EasyEmailStudio = dynamic(() => import('@/components/editor/EasyEmailStudio'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-slate-100 text-sm text-slate-600">
      Loading Aeoral Email Studio...
    </div>
  ),
});

export default function HomePage() {
  return <EasyEmailStudio embedMode={false} />;
}

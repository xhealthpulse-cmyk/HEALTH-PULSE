import React from 'react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';

export const AuroraBackground: React.FC = () => {
  const { state } = useAuroraHealth();
  const isDark = state.darkTheme;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      style={{
        backgroundColor: isDark ? '#040705' : '#eef7f1',
      }}
    >
      {/* Emerald Aurora Blob */}
      <div
        className="animate-aurora-1 absolute -top-28 -left-24 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full blur-[110px]"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(34, 197, 94, 0.30) 0%, rgba(34, 197, 94, 0) 70%)'
            : 'radial-gradient(circle, rgba(34, 197, 94, 0.28) 0%, rgba(34, 197, 94, 0) 70%)',
        }}
      />

      {/* Electric Mint Aurora Blob */}
      <div
        className="animate-aurora-2 absolute top-[18%] -right-28 w-[440px] h-[440px] sm:w-[620px] sm:h-[620px] rounded-full blur-[120px]"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(74, 222, 128, 0.22) 0%, rgba(74, 222, 128, 0) 72%)'
            : 'radial-gradient(circle, rgba(74, 222, 128, 0.24) 0%, rgba(74, 222, 128, 0) 72%)',
        }}
      />

      {/* Deep Forest Green Aurora Blob */}
      <div
        className="animate-aurora-3 absolute -bottom-32 left-[14%] w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full blur-[115px]"
        style={{
          background: isDark
            ? 'radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, rgba(16, 185, 129, 0) 72%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0) 72%)',
        }}
      />
    </div>
  );
};

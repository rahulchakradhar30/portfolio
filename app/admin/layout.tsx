export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-static-workspace min-h-[100dvh] bg-[#FAFAFA] text-[#111111]">
      <style>{`
        .admin-static-workspace,
        .admin-static-workspace * {
          animation-iteration-count: 1;
        }
        .admin-static-workspace .pop-float-y,
        .admin-static-workspace .pop-float-slow,
        .admin-static-workspace .pop-spin-slow,
        .admin-static-workspace .pop-pulse-scale,
        .admin-static-workspace [class*="zg-float"],
        .admin-static-workspace [class*="animate-float"] {
          animation: none !important;
          transform: none !important;
        }
        .admin-static-workspace .animate-spin {
          animation: spin 1s linear infinite !important;
        }
        .admin-static-workspace .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite !important;
        }
      `}</style>
      {children}
    </div>
  );
}

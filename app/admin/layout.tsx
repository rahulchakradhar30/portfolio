export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-static-workspace min-h-[100dvh] bg-[#FAFAFA] text-[#111111]">
      <style>{`
        html .admin-static-workspace,
        html .admin-static-workspace main,
        html .admin-static-workspace main *,
        html .admin-static-workspace section,
        html .admin-static-workspace section *,
        html .admin-static-workspace article,
        html .admin-static-workspace article *,
        html .admin-static-workspace h1,
        html .admin-static-workspace h2,
        html .admin-static-workspace h3,
        html .admin-static-workspace p,
        html .admin-static-workspace a,
        html .admin-static-workspace button,
        html .admin-static-workspace img,
        html .admin-static-workspace .pop-float-y,
        html .admin-static-workspace .pop-float-slow,
        html .admin-static-workspace .pop-spin-slow,
        html .admin-static-workspace .pop-pulse-scale,
        html .admin-static-workspace [class*="pop-shadow-"],
        html .admin-static-workspace [class*="zg-float"],
        html .admin-static-workspace [class*="animate-float"],
        html .admin-static-workspace [class*="popart-halftone"] {
          animation: none !important;
          will-change: auto !important;
        }
        html .admin-static-workspace .animate-spin {
          animation: spin 1s linear infinite !important;
        }
        html .admin-static-workspace .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite !important;
        }
      `}</style>
      {children}
    </div>
  );
}

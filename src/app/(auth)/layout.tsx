// src/app/(auth)/layout.tsx
// Simple layout for auth pages (no authentication required)

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      {children}
    </div>
  );
}

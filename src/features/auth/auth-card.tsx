export function AuthCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-md rounded-lg bg-white p-7 text-foreground shadow-2xl sm:p-9">
      <h1 className="text-2xl font-bold text-navy">{title}</h1>
      <p className="mt-1.5 mb-6 text-sm text-muted-foreground">{description}</p>
      {children}
    </div>
  );
}

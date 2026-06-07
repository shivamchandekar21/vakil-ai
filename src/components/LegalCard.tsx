export function LegalCard({ title, content }: { title: string, content: string }) {
  return (
    <div className="p-4 border rounded-lg bg-card shadow-sm mb-4">
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{content}</p>
    </div>
  );
}

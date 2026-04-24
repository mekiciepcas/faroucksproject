export default function ExportsPage() {
  const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  const items: Array<{ key: 'members' | 'payments' | 'opportunities' | 'events'; label: string }> = [
    { key: 'members', label: 'Membres' },
    { key: 'payments', label: 'Paiements' },
    { key: 'opportunities', label: 'Opportunités' },
    { key: 'events', label: 'Événements' },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Exports CSV</h1>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((i) => (
          <li key={i.key} className="card flex items-center justify-between">
            <span className="font-medium">{i.label}</span>
            <a href={`${base}/admin/export/${i.key}.csv`} className="btn-primary text-sm">Télécharger CSV</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

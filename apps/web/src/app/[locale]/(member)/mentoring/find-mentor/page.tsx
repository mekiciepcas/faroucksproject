'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function FindMentorPage() {
  const router = useRouter();
  const [field, setField] = useState('');
  const [duration, setDuration] = useState(6);
  const [objectives, setObjectives] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="card max-w-xl mx-auto space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        try {
          await mentoringResource(api).requestMentorship({
            fieldOfInterest: field,
            durationMonths: duration,
            objectives,
          });
          router.push('/mentoring');
        } catch (err) {
          setError('Aucun mentor disponible pour le moment. Réessayez plus tard.');
        }
      }}
    >
      <h1 className="text-2xl font-bold text-brand-green">Trouver un mentor</h1>
      <div>
        <label className="label">Domaine d&rsquo;intérêt</label>
        <input className="input" value={field} onChange={(e) => setField(e.target.value)} />
      </div>
      <div>
        <label className="label">Durée (mois)</label>
        <input
          type="number"
          min={1}
          max={24}
          className="input"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
        />
      </div>
      <div>
        <label className="label">Vos objectifs</label>
        <textarea
          rows={6}
          className="input"
          value={objectives}
          onChange={(e) => setObjectives(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button className="btn-primary w-full">Trouver un mentor</button>
    </form>
  );
}

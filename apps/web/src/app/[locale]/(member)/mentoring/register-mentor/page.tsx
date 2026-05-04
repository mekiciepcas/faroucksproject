'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function RegisterMentorPage() {
  const router = useRouter();
  const [areas, setAreas] = useState('');
  const [hours, setHours] = useState(2);
  const [langs, setLangs] = useState('fr,en');
  const [bio, setBio] = useState('');

  return (
    <form
      className="card max-w-xl mx-auto space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await mentoringResource(api).registerMentor({
          expertiseAreas: areas
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          availabilityPerMonth: hours,
          languages: langs
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          shortBio: bio,
        });
        router.push('/mentoring');
      }}
    >
      <h1 className="text-2xl font-bold text-brand-green">Devenir mentor</h1>
      <div>
        <label className="label">Domaines d&rsquo;expertise (séparés par des virgules)</label>
        <input className="input" value={areas} onChange={(e) => setAreas(e.target.value)} />
      </div>
      <div>
        <label className="label">Heures disponibles par mois</label>
        <input
          type="number"
          min={1}
          max={40}
          className="input"
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
        />
      </div>
      <div>
        <label className="label">Langues (codes ISO, séparés par virgules)</label>
        <input className="input" value={langs} onChange={(e) => setLangs(e.target.value)} />
      </div>
      <div>
        <label className="label">Bio courte</label>
        <textarea rows={5} className="input" value={bio} onChange={(e) => setBio(e.target.value)} />
      </div>
      <button className="btn-primary w-full">Je m&rsquo;inscris</button>
    </form>
  );
}

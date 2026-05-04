'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { opportunities as opportunitiesResource } from '@alumni/sdk';
import { CreateOpportunityDtoSchema, type CreateOpportunityDto } from '@alumni/types';
import { COMMON_COUNTRIES, OPPORTUNITY_TYPES, SECTORS } from '@alumni/config';

import { api } from '@/lib/api';

export default function NewOpportunity() {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<CreateOpportunityDto>({
    resolver: zodResolver(CreateOpportunityDtoSchema),
    defaultValues: { type: 'JOB' },
  });

  const onSubmit = handleSubmit(async (data) => {
    await opportunitiesResource(api).create(data);
    router.push('/opportunities');
  });

  return (
    <form onSubmit={onSubmit} className="card max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-brand-green">Publier une opportunité</h1>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Type</label>
          <select className="input" {...register('type')}>
            {OPPORTUNITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Secteur</label>
          <select className="input" {...register('sector')}>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Titre</label>
        <input className="input" {...register('title')} />
      </div>
      <div>
        <label className="label">Entreprise / Organisation</label>
        <input className="input" {...register('company')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Lieu</label>
          <input className="input" {...register('location')} />
        </div>
        <div>
          <label className="label">Pays</label>
          <select className="input" {...register('country')}>
            {COMMON_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Description</label>
        <textarea rows={6} className="input" {...register('description')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Lien candidature (optionnel)</label>
          <input type="url" className="input" {...register('applyUrl')} />
        </div>
        <div>
          <label className="label">E-mail contact (optionnel)</label>
          <input type="email" className="input" {...register('contactEmail')} />
        </div>
      </div>

      <button className="btn-primary w-full" disabled={formState.isSubmitting}>
        Publier
      </button>
    </form>
  );
}

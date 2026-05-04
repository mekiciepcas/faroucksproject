'use client';

import { useState } from 'react';

import { auth } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function ResetPage() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <form
        className="card w-full max-w-md"
        onSubmit={async (e) => {
          e.preventDefault();
          await auth(api).requestPasswordReset({ email });
          setDone(true);
        }}
      >
        <h1 className="text-2xl font-bold text-brand-green mb-3">Mot de passe oublié</h1>
        {done ? (
          <p>Si l\u2019adresse correspond à un compte, un e-mail vous a été envoyé.</p>
        ) : (
          <>
            <label htmlFor="email" className="label">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn-primary w-full mt-4">Envoyer le lien</button>
          </>
        )}
      </form>
    </main>
  );
}

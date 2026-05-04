'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface CollectionChartDatum {
  month: string;
  collectedFcfa: number;
}

export default function CollectionChart({ data }: { data: CollectionChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="collectedFcfa" fill="#008751" />
      </BarChart>
    </ResponsiveContainer>
  );
}

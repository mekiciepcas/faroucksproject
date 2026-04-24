/**
 * Seed script - founding committee + AppSettings + sample data.
 * Run: pnpm --filter @alumni/api db:seed
 */
import { PrismaClient, Program, Role, UserStatus, Visibility } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function upsertSetting(key: string, value: unknown) {
  await prisma.appSetting.upsert({
    where: { key },
    update: { value: value as never },
    create: { key, value: value as never },
  });
}

async function main() {
  console.log('Seeding AppSettings (FSD §10 - AG-dependent values)…');

  // FSD Expert Note 1: network name to be validated at AG.
  await upsertSetting('network_name', 'Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d\u2019Ivoire)');
  // FSD Expert Note 2: membership fee stays null until AG vote.
  await upsertSetting('membership_fee_fcfa', null);
  await upsertSetting('gala_ticket_fcfa', null);
  await upsertSetting('privacy_policy_url', '/legal/privacy');
  await upsertSetting('terms_url', '/legal/terms');
  await upsertSetting('ag_validated_at', null);

  // Bootstrap admin
  const adminEmail = process.env.ADMIN_BOOTSTRAP_EMAIL ?? 'admin@alumni-2ie.org';
  const adminPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? 'ChangeMe!Now2026';

  console.log(`Seeding admin user (${adminEmail})…`);
  const passwordHash = await argon2.hash(adminPassword);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      firstName: 'Founding',
      lastName: 'Admin',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          title: 'Digital Officer',
          employer: 'Alumni Network 2iE & EIER-ESTHER',
          city: 'Abidjan',
          country: 'CI',
          program: Program.TWO_IE,
          fieldOfStudy: 'Civil Engineering',
          phoneVisibility: Visibility.HIDDEN,
          emailVisibility: Visibility.HIDDEN,
          openToMentoring: true,
        },
      },
    },
  });

  console.log(`Admin ready: ${admin.email}`);

  // Seed an "AG" event
  const ag = await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-00000000ag01' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-00000000ag01',
      title: 'Constituent General Assembly',
      type: 'AG',
      startsAt: new Date('2026-09-19T09:00:00+00:00'),
      endsAt: new Date('2026-09-19T17:00:00+00:00'),
      location: 'Abidjan, Côte d\u2019Ivoire',
      description:
        'Premier rassemblement officiel du réseau pour valider les statuts, le bureau exécutif et la cotisation annuelle.',
      organizerId: admin.id,
    },
  });

  // Seed Gala
  await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-0000000gala1' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-0000000gala1',
      title: 'Launch Gala',
      type: 'GALA',
      startsAt: new Date('2026-11-28T19:00:00+00:00'),
      endsAt: new Date('2026-11-29T00:00:00+00:00'),
      location: 'Abidjan, Côte d\u2019Ivoire',
      description: 'Soirée de lancement du réseau Alumni 2iE & EIER-ESTHER.',
      organizerId: admin.id,
    },
  });

  console.log(`Seeded events: AG=${ag.id}`);
  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

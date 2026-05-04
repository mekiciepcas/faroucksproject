import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';

import { AppModule } from '../src/app.module';

describe('API integration', () => {
  let app: INestApplication;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        'DATABASE_URL must be set (CI provides alumni_test; local: same URL as Prisma or a dedicated test DB).',
      );
    }
    process.env.AUTH_AUTO_ACTIVATE_USERS = 'true';
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-min-32-characters-long-aaaa';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns ok when DB is reachable', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: true });
    expect(res.body.ts).toBeDefined();
  });

  it('POST /auth/register then POST /auth/login issues tokens', async () => {
    const email = `integration-${Date.now()}@example.test`;
    const password = 'SecurePass123';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email,
        password,
        firstName: 'Int',
        lastName: 'Test',
        graduationYear: 2020,
        program: '2iE',
        acceptTerms: true,
      })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    expect(login.body.accessToken).toBeTruthy();
    expect(login.body.user?.email).toBe(email.toLowerCase());
  });

  it('GET /admin/users without token returns 401', async () => {
    await request(app.getHttpServer()).get('/admin/users').expect(401);
  });
});

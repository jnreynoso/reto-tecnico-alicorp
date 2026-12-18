import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '@infrastructure/presentation/http/configureApp.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

const BASE = '/v1/account-days';
const DAY = `${BASE}/104020010/2026-11-16`;
const CLOSURE = { closingBalanceInCents: 115_000, currency: 'PEN' };

describe('POST account day closures', () => {
  let app: INestApplication;
  const server = () => app.getHttpServer() as Parameters<typeof request>[0];
  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterEach(async () => {
    await app.close();
  });

  it('validates input and preserves the day until a successful close', async () => {
    await request(server())
      .post(`${DAY}/closures`)
      .send(CLOSURE)
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'DAY_NOT_FOUND' } });
      });
    await request(server())
      .post(BASE)
      .send({
        accountNumber: '104020010',
        date: '2026-11-16',
        openingBalanceInCents: 100_000,
        currency: 'PEN',
      })
      .expect(201);
    await request(server())
      .post(`${DAY}/movements`)
      .send({ kind: 'CREDIT', amountInCents: 25_000, currency: 'PEN', description: 'Cobranza' })
      .expect(201);
    await request(server())
      .post(`${DAY}/movements`)
      .send({ kind: 'DEBIT', amountInCents: 10_000, currency: 'PEN', description: 'Cargo' })
      .expect(201);
    await request(server())
      .post(`${DAY}/closures`)
      .send({ ...CLOSURE, closingBalanceInCents: 1.5 })
      .expect(422);
    await request(server())
      .post(`${DAY}/closures`)
      .send({ closingBalanceInCents: 115_000 })
      .expect(422);
    for (const [amount, detail] of [
      [114_000, 'Faltante: 1000 centavos PEN.'],
      [116_000, 'Excedente: 1000 centavos PEN.'],
    ] as const) {
      await request(server())
        .post(`${DAY}/closures`)
        .send({ ...CLOSURE, closingBalanceInCents: amount })
        .expect(400)
        .expect(({ body }) => {
          expect(body).toMatchObject({
            error: { code: 'CLOSING_BALANCE_MISMATCH', details: [detail] },
          });
        });
      await request(server())
        .get(DAY)
        .expect(200)
        .expect(({ body }) => {
          expect(body).toMatchObject({ status: 'OPEN', calculatedClosingInCents: 115_000 });
        });
    }
    await request(server())
      .post(`${DAY}/closures`)
      .send(CLOSURE)
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'CLOSED', calculatedClosingInCents: 115_000 });
      });
    await request(server())
      .post(`${DAY}/closures`)
      .send(CLOSURE)
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'DAY_CLOSED' } });
      });
    await request(server())
      .post(`${DAY}/movements`)
      .send({ kind: 'DEBIT', amountInCents: 1, currency: 'PEN', description: 'Cargo' })
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'DAY_CLOSED' } });
      });
    await request(server())
      .get(DAY)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 'CLOSED', calculatedClosingInCents: 115_000 });
        expect(body).toMatchObject({ movements: [{ kind: 'CREDIT' }, { kind: 'DEBIT' }] });
      });
  });
});

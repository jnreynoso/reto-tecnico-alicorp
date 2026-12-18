import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '@infrastructure/presentation/http/configureApp.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

const BASE = '/v1/account-days';
const URL = `${BASE}/104020010/2026-11-16`;
const DAY = {
  accountNumber: '104020010',
  date: '2026-11-16',
  currency: 'PEN',
  openingBalanceInCents: Number.MAX_SAFE_INTEGER,
};

describe('Account day HTTP regressions', () => {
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

  it('rejects overflow, keeps the original balance and rejects an incorrect close', async () => {
    await request(server()).post(BASE).send(DAY).expect(201);
    await request(server())
      .post(`${URL}/movements`)
      .send({ kind: 'CREDIT', amountInCents: 2, currency: 'PEN', description: 'Abono' })
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'INVALID_AMOUNT' } });
      });
    await request(server())
      .post(`${URL}/closures`)
      .send({ closingBalanceInCents: Number.MAX_SAFE_INTEGER - 1, currency: 'PEN' })
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          error: { code: 'CLOSING_BALANCE_MISMATCH', details: ['Faltante: 1 centavos PEN.'] },
        });
      });
    await request(server())
      .get(URL)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          status: 'OPEN',
          movements: [],
          calculatedClosingInCents: Number.MAX_SAFE_INTEGER,
        });
      });
  });

  it('returns the common Spanish validation envelope for invalid input and malformed JSON', async () => {
    await request(server())
      .post(BASE)
      .send({ ...DAY, date: '2026-99-99' })
      .expect(422)
      .expect(({ body }) => {
        expect(body).toEqual({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'La solicitud contiene datos inválidos.',
            details: ['La fecha debe ser un día válido del calendario.'],
          },
        });
      });
    await request(server())
      .post(BASE)
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(422)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          error: { code: 'VALIDATION_ERROR', message: 'La solicitud contiene datos inválidos.' },
        });
      });
    await request(server())
      .post(`${URL}/closures`)
      .send({ closingBalanceInCents: 1.5, currency: 'PEN' })
      .expect(422)
      .expect(({ body }) => {
        expect(body).toEqual({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'La solicitud contiene datos inválidos.',
            details: ['El saldo final debe estar en centavos enteros.'],
          },
        });
      });
  });
});

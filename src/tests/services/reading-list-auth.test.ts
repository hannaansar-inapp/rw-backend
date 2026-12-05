import { Request, Response, NextFunction } from 'express';
import auth from '../../app/routes/auth/auth';

describe('Reading List Auth Tests', () => {
  describe('auth.required middleware', () => {
    it('calls next with UnauthorizedError when no token is present', (done) => {
      const req = {
        headers: {},
      } as unknown as Request;
      const res = {} as Response;
      const next: NextFunction = (err?: any) => {
        try {
          expect(err).toBeDefined();
          expect(err.name).toBe('UnauthorizedError');
          done();
        } catch (e) {
          done(e);
        }
      };

      auth.required(req, res, next);
    });

    it('calls next with UnauthorizedError for any endpoint without token', (done) => {
      const req = {
        headers: {},
      } as unknown as Request;
      const res = {} as Response;
      const next: NextFunction = (err?: any) => {
        try {
          expect(err).toBeDefined();
          expect(err.name).toBe('UnauthorizedError');
          done();
        } catch (e) {
          done(e);
        }
      };

      auth.required(req, res, next);
    });

    it('calls next without error when valid token is present', (done) => {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign({ user: { id: 1 } }, 'superSecret', {
        expiresIn: '60d',
      });

      const req = {
        headers: {
          authorization: `Token ${token}`,
        },
      } as unknown as Request;
      const res = {} as Response;
      const next: NextFunction = (err?: any) => {
        try {
          expect(err).toBeUndefined();
          done();
        } catch (e) {
          done(e);
        }
      };

      auth.required(req, res, next);
    });
  });
});
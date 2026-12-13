import { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler';
import { UserRole } from '../types/session';

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session?.user) {
    next(new AppError('Authentication required', 401));
    return;
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.session?.user) {
      next(new AppError('Authentication required', 401));
      return;
    }
    if (!allowedRoles.includes(req.session.user.role)) {
      next(new AppError('Forbidden: insufficient permissions', 403));
      return;
    }
    next();
  };
}

export const requireAdmin = requireRole('Admin');
export const requireCustomer = requireRole('Customer');

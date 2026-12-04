import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { AddressModel } from '../models/index.js';
import type { AddressRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

export async function listAddresses(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const docs = await AddressModel.find({ userId: req.user!.userId }).sort({ isDefault: -1, createdAt: -1 });
    res.json({ addresses: mapDocs<AddressRecord>(docs) });
  } catch (err) {
    next(err);
  }
}

export async function createAddress(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.body.isDefault) {
      await AddressModel.updateMany({ userId: req.user!.userId }, { $set: { isDefault: false } });
    }
    const created = await AddressModel.create({
      ...req.body,
      userId: req.user!.userId,
    });
    res.status(201).json({ address: mapDoc<AddressRecord>(created) });
  } catch (err) {
    next(err);
  }
}

export async function deleteAddress(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Address not found' });
    const result = await AddressModel.deleteOne({ _id: id, userId: req.user!.userId });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Address not found' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

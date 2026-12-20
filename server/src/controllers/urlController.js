import mongoose from 'mongoose';
import Url from '../models/Url.js';
import Click from '../models/Click.js';
import { validateUrl } from '../utils/validateUrl.js';
import { generateShortCode } from '../utils/generateShortCode.js';

const MAX_COLLISION_RETRIES = 5;
const ALIAS_PATTERN = /^[A-Za-z0-9_-]+$/;
const RESERVED_ALIASES = new Set([
  'api',
  'auth',
  'analytics',
  'health',
  'urls',
  'login',
  'register',
  'signup',
  'logout',
  'admin',
]);

function validateCustomAlias(rawAlias) {
  if (typeof rawAlias !== 'string') {
    return { isValid: true, alias: null };
  }

  const trimmed = rawAlias.trim();
  if (!trimmed) {
    return { isValid: true, alias: null };
  }

  if (trimmed.length < 3 || trimmed.length > 32) {
    return {
      isValid: false,
      error: 'Custom alias must be between 3 and 32 characters.',
    };
  }

  if (!ALIAS_PATTERN.test(trimmed)) {
    return {
      isValid: false,
      error: 'Custom alias may only contain letters, numbers, hyphens, and underscores.',
    };
  }

  if (RESERVED_ALIASES.has(trimmed.toLowerCase())) {
    return {
      isValid: false,
      error: 'That alias is reserved. Please choose a different one.',
    };
  }

  return { isValid: true, alias: trimmed };
}

function buildShortUrl(shortCode, req) {
  const configuredBase = process.env.BASE_URL?.trim();
  const baseUrl = configuredBase || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl.replace(/\/+$/, '')}/${shortCode}`;
}

function formatUrlResponse(urlDoc, req) {
  return {
    id: urlDoc._id,
    originalUrl: urlDoc.originalUrl,
    shortCode: urlDoc.shortCode,
    shortUrl: buildShortUrl(urlDoc.shortCode, req),
    clickCount: urlDoc.clickCount,
    isActive: urlDoc.isActive,
    expiresAt: urlDoc.expiresAt ?? null,
    createdAt: urlDoc.createdAt,
  };
}

export async function createUrl(req, res, next) {
  try {
    const validation = validateUrl(req.body?.originalUrl);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const aliasValidation = validateCustomAlias(req.body?.customAlias);
    if (!aliasValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: aliasValidation.error,
      });
    }

    let createdUrl = null;

    if (aliasValidation.alias) {
      try {
        createdUrl = await Url.create({
          originalUrl: validation.normalizedUrl,
          shortCode: aliasValidation.alias,
          ownerId: req.user.id,
        });
      } catch (error) {
        if (error.code === 11000) {
          return res.status(409).json({
            success: false,
            message: 'That custom alias is already taken. Please try another one.',
          });
        }
        throw error;
      }
    } else {
      // Rely on MongoDB's unique index to prevent race-condition duplicates,
      // retrying a limited number of times if a generated code collides.
      for (let attempt = 1; attempt <= MAX_COLLISION_RETRIES; attempt += 1) {
        const shortCode = generateShortCode();

        try {
          createdUrl = await Url.create({
            originalUrl: validation.normalizedUrl,
            shortCode,
            ownerId: req.user.id,
          });
          break;
        } catch (error) {
          if (error.code === 11000) {
            continue;
          }
          throw error;
        }
      }
    }

    if (!createdUrl) {
      return res.status(409).json({
        success: false,
        message: 'Could not generate a unique short code. Please try again.',
      });
    }

    return res.status(201).json({
      success: true,
      data: formatUrlResponse(createdUrl, req),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listUrls(req, res, next) {
  try {
    const urls = await Url.find({ ownerId: req.user.id }).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      data: urls.map((urlDoc) => formatUrlResponse(urlDoc, req)),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getUrlById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid URL id.',
      });
    }

    // Scope lookup by ownerId so users cannot probe whether another user's URL exists.
    const urlDoc = await Url.findOne({ _id: id, ownerId: req.user.id }).lean();

    if (!urlDoc) {
      return res.status(404).json({
        success: false,
        message: 'URL not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: formatUrlResponse(urlDoc, req),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteUrl(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid URL id.',
      });
    }

    const deletedUrl = await Url.findOneAndDelete({
      _id: id,
      ownerId: req.user.id,
    }).lean();

    if (!deletedUrl) {
      return res.status(404).json({
        success: false,
        message: 'URL not found.',
      });
    }

    await Click.deleteMany({ urlId: deletedUrl._id });

    return res.status(200).json({
      success: true,
      data: {
        id: deletedUrl._id,
      },
    });
  } catch (error) {
    return next(error);
  }
}

import Url from '../models/Url.js';
import Click from '../models/Click.js';
import { validateUrl } from '../utils/validateUrl.js';

export async function redirectToOriginalUrl(req, res, next) {
  try {
    const { shortCode } = req.params;

    const urlDoc = await Url.findOne({ shortCode });

    if (!urlDoc) {
      return res.status(404).json({
        success: false,
        message: 'Short link not found.',
      });
    }

    if (!urlDoc.isActive) {
      return res.status(410).json({
        success: false,
        message: 'This short link is inactive.',
      });
    }

    if (urlDoc.expiresAt && urlDoc.expiresAt.getTime() <= Date.now()) {
      return res.status(410).json({
        success: false,
        message: 'This short link has expired.',
      });
    }

    // Re-validate stored URL protocol as defense-in-depth against open redirects.
    const validation = validateUrl(urlDoc.originalUrl);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Stored destination URL is invalid.',
      });
    }

    // Use atomic $inc to avoid lost updates under concurrent clicks,
    // and record the click event before sending a temporary redirect (302)
    // so browsers do not cache the redirect and bypass click tracking.
    await Promise.all([
      Click.create({ urlId: urlDoc._id }),
      Url.updateOne({ _id: urlDoc._id }, { $inc: { clickCount: 1 } }),
    ]);

    return res.redirect(302, validation.normalizedUrl);
  } catch (error) {
    return next(error);
  }
}

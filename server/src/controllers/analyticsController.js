import Url from '../models/Url.js';
import Click from '../models/Click.js';

const DEFAULT_DAYS = 7;
const MIN_DAYS = 1;
const MAX_DAYS = 90;
const TOP_LINKS_LIMIT = 5;

function parseDaysParam(rawDays) {
  const parsed = Number.parseInt(rawDays, 10);
  if (Number.isNaN(parsed)) {
    return DEFAULT_DAYS;
  }
  return Math.min(Math.max(parsed, MIN_DAYS), MAX_DAYS);
}

function buildShortUrl(shortCode, req) {
  const configuredBase = process.env.BASE_URL?.trim();
  const baseUrl = configuredBase || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl.replace(/\/+$/, '')}/${shortCode}`;
}

function toUtcDateKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function getAnalytics(req, res, next) {
  try {
    const days = parseDaysParam(req.query.days);
    const ownerId = req.user.id;
    const now = new Date();

    // Start at UTC midnight (days - 1) days ago so the chart covers exactly `days` full date buckets.
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const userUrls = await Url.find({ ownerId })
      .select('_id originalUrl shortCode clickCount isActive expiresAt createdAt')
      .sort({ clickCount: -1, createdAt: -1 })
      .lean();

    const urlIds = userUrls.map((item) => item._id);

    const totalLinks = userUrls.length;
    const activeLinks = userUrls.filter(
      (item) => item.isActive && (!item.expiresAt || new Date(item.expiresAt).getTime() > now.getTime())
    ).length;
    const totalClicks = userUrls.reduce((sum, item) => sum + (item.clickCount || 0), 0);

    const aggregatedDaily =
      urlIds.length === 0
        ? []
        : await Click.aggregate([
            {
              $match: {
                urlId: { $in: urlIds },
                clickedAt: { $gte: startDate },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ]);

    const countsByDate = new Map(aggregatedDaily.map((entry) => [entry._id, entry.count]));

    // Zero-fill every day in range so the trend chart has a continuous timeline.
    const dailyClicks = [];
    let clicksInRange = 0;

    for (let i = 0; i < days; i += 1) {
      const bucketDate = new Date(startDate);
      bucketDate.setUTCDate(startDate.getUTCDate() + i);
      const dateKey = toUtcDateKey(bucketDate);
      const count = countsByDate.get(dateKey) || 0;
      clicksInRange += count;
      dailyClicks.push({ date: dateKey, count });
    }

    const topLinks = userUrls.slice(0, TOP_LINKS_LIMIT).map((item) => ({
      id: item._id,
      shortCode: item.shortCode,
      shortUrl: buildShortUrl(item.shortCode, req),
      originalUrl: item.originalUrl,
      clickCount: item.clickCount,
      isActive: item.isActive,
      expiresAt: item.expiresAt ?? null,
      createdAt: item.createdAt,
    }));

    return res.status(200).json({
      success: true,
      data: {
        rangeDays: days,
        summary: {
          totalLinks,
          activeLinks,
          totalClicks,
          clicksInRange,
        },
        dailyClicks,
        topLinks,
      },
    });
  } catch (error) {
    return next(error);
  }
}

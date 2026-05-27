// utils/chartDataHelpers.js
import api from './apiHelper'; // Import your new Axios helper

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Generates an array of { start, end, label } bucket objects for the given period.
// Each bucket covers a date range — the last bucket always ends today so the
// current partial period (e.g. current month) is always included.
const generateChartBuckets = (period) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (period === 'year') {
    // 12 calendar month buckets: 11 complete past months + current partial month
    const buckets = [];
    for (let i = 11; i >= 0; i--) {
      const start = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const end = i === 0
        ? today
        : new Date(today.getFullYear(), today.getMonth() - i + 1, 0); // last day of month
      buckets.push({ start, end, label: MONTHS[start.getMonth()] });
    }
    return buckets;
  }

  // Week: always exactly 7 one-day buckets (today and the 6 days before it)
  // The general rounding formula breaks down here because step = 6/7 ≈ 0.857,
  // causing some days to collide and others to be skipped.
  if (period === 'week') {
    const buckets = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      buckets.push({ start: d, end: d, label: DAYS[d.getDay()] });
    }
    return buckets;
  }

  // For month/quarter: divide the total range into N equal-width buckets
  const configs = {
    month:   { numPoints: 10, totalDays: 29 },
    quarter: { numPoints: 12, totalDays: 89 },
  };
  const { numPoints, totalDays } = configs[period];

  const rangeStart = new Date(today);
  rangeStart.setDate(today.getDate() - totalDays);

  const buckets = [];
  for (let i = 0; i < numPoints; i++) {
    const start = new Date(rangeStart);
    start.setDate(rangeStart.getDate() + Math.round(i * totalDays / numPoints));

    const end = i === numPoints - 1
      ? today
      : (() => {
          const d = new Date(rangeStart);
          d.setDate(rangeStart.getDate() + Math.round((i + 1) * totalDays / numPoints) - 1);
          return d;
        })();

    const labelDate = i === numPoints - 1 ? today : start;
    const label = `${MONTHS[labelDate.getMonth()]} ${labelDate.getDate()}`;

    buckets.push({ start, end, label });
  }
  return buckets;
};

// Aggregates snapshots within a bucket using the latest snapshot per entity.
// entityKey is the field name used to identify unique entities (e.g. 'account_id', 'role_id').
const aggregateBucket = (allSnapshots, bucket, entityKey) => {
  const startStr = formatDate(bucket.start);
  const endStr = formatDate(bucket.end);

  const inBucket = allSnapshots.filter(s =>
    s.snapshot_date >= startStr && s.snapshot_date <= endStr
  );

  // Keep only the latest snapshot per entity to avoid double-counting
  const latestPerEntity = {};
  inBucket.forEach(s => {
    const id = s[entityKey];
    if (!latestPerEntity[id] || s.snapshot_date > latestPerEntity[id].snapshot_date)
      latestPerEntity[id] = s;
  });

  return Object.values(latestPerEntity);
};

// --- FETCH FUNCTIONS USING THE API HELPER ---

export const fetchChartData = async (period) => {
  try {
    const buckets = generateChartBuckets(period);
    const startDate = buckets[0].start;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const response = await api.get('/accounts/daily-snapshots', {
      params: {
        start_date: formatDate(startDate),
        end_date: formatDate(today)
      }
    });

    const allSnapshots = response.data.snapshots || [];

    const apvData = buckets.map(bucket => {
      const snaps = aggregateBucket(allSnapshots, bucket, 'account_id');
      const totalAPV = snaps.reduce((sum, s) => sum + (s.apv_score || 0), 0);
      return {
        label: bucket.label,
        value: totalAPV,
        display: `$${(totalAPV / 1000).toFixed(1)}K`,
        date: formatDate(bucket.end)
      };
    });

    const tfiData = buckets.map(bucket => {
      const startStr = formatDate(bucket.start);
      const endStr = formatDate(bucket.end);
      // Average all non-zero TFI snapshots in the bucket (not just the latest per account),
      // so that zero-value cron entries don't suppress the historical non-zero data.
      const withTFI = allSnapshots.filter(s =>
        s.snapshot_date >= startStr && s.snapshot_date <= endStr && (s.tfi_score || 0) > 0
      );
      const avgTFI = withTFI.length > 0
        ? withTFI.reduce((sum, s) => sum + s.tfi_score, 0) / withTFI.length
        : 0;
      return { label: bucket.label, value: avgTFI, date: formatDate(bucket.end) };
    });

    return { apv: apvData, tfi: tfiData };
  } catch (error) {
    console.error('Error fetching chart data:', error);
    return { apv: [], tfi: [] };
  }
};

export const fetchRoleChartData = async (period) => {
  try {
    const buckets = generateChartBuckets(period);
    const startDate = buckets[0].start;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const response = await api.get('/roles/daily-snapshots', {
      params: {
        start_date: formatDate(startDate),
        end_date: formatDate(today)
      }
    });

    const allSnapshots = response.data.snapshots || [];

    const tfiData = buckets.map(bucket => {
      const startStr = formatDate(bucket.start);
      const endStr = formatDate(bucket.end);
      // Average all non-zero TFI snapshots in the bucket (not just the latest per role),
      // so that zero-value cron entries don't suppress the historical non-zero data.
      const withTFI = allSnapshots.filter(s =>
        s.snapshot_date >= startStr && s.snapshot_date <= endStr && (s.tfi_score || 0) > 0
      );
      const avgTFI = withTFI.length > 0
        ? withTFI.reduce((sum, s) => sum + s.tfi_score, 0) / withTFI.length
        : 0;
      return { label: bucket.label, value: avgTFI, date: formatDate(bucket.end) };
    });

    return { tfi: tfiData };
  } catch (error) {
    console.error('Error fetching role chart data:', error);
    return { tfi: [] };
  }
};

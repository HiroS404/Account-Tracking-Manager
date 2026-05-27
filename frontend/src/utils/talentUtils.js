// Seniority label formatter
export const formatSeniority = (s) => {
  if (!s) return '—';
  const map = {
    junior:    'Junior',
    mid:       'Mid-Level',
    senior:    'Senior',
    lead:      'Lead',
    principal: 'Principal',
  };
  return map[s.toLowerCase()] ?? s;
};

// Salary range formatter — convert annual USD min/max to monthly PHP
export const formatSalaryRange = (min, max) => {
  if ((!min || Number(min) === 0) && (!max || Number(max) === 0)) return '—';
  if (min && max) return `$${Number(min).toLocaleString()} – $${Number(max).toLocaleString()}`;
  if (min) return `$${Number(min).toLocaleString()}+`;
  return `Up to $${Number(max).toLocaleString()}`;
};
import { useState, useEffect } from 'react';
import api from '../utils/apiHelper';

export const useAccountMetrics = (period = 'month') => {
  const [metrics, setMetrics]               = useState(null);
  const [previousMetrics, setPreviousMetrics] = useState(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);

        const { startDate, endDate } = calculateDateRange(period);

        const daysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
        const prevEndDate = new Date(startDate);
        prevEndDate.setDate(prevEndDate.getDate() - 1);
        const prevStartDate = new Date(prevEndDate);
        prevStartDate.setDate(prevEndDate.getDate() - (daysDiff - 1));

        const formatDate = (date) => {
          const year  = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day   = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };

        // ── FIX: use the shared api helper (respects baseURL + auth interceptor)
        //    instead of raw fetch with hardcoded localhost:80
        const [currentRes, previousRes] = await Promise.all([
          api.get('/accounts', {
            params: {
              start_date: formatDate(startDate),
              end_date:   formatDate(endDate),
            }
          }),
          api.get('/accounts', {
            params: {
              start_date: formatDate(prevStartDate),
              end_date:   formatDate(prevEndDate),
            }
          }),
        ]);

        setMetrics(currentRes.data);
        setPreviousMetrics(previousRes.data);
        setError(null);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching account metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [period]);

  return { metrics, previousMetrics, loading, error };
};

const calculateDateRange = (period) => {
  const endDate   = new Date();
  const startDate = new Date(endDate);

  switch (period) {
    case 'week':    startDate.setDate(startDate.getDate() - 6);   break;
    case 'month':   startDate.setDate(startDate.getDate() - 29);  break;
    case 'quarter': startDate.setDate(startDate.getDate() - 89);  break;
    case 'year':    startDate.setDate(startDate.getDate() - 364); break;
    default:        startDate.setDate(startDate.getDate() - 29);  break;
  }

  return { startDate, endDate };
};
import { useQuery } from '@tanstack/react-query';
import type { PublicPortfolio } from '@/types/database';

export const usePortfolioData = () => {
  return useQuery<PublicPortfolio, Error>({
    queryKey: ['portfolioData'],
    queryFn: async () => {
      // In development, fetch from the live Express API.
      // In production (GitHub Pages), fetch from the statically generated JSON file.
      const url = import.meta.env.DEV ? '/api/portfolio' : '/data/portfolio.json';
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      
      const rawData = await response.json();
      
      // Recursively map 'pt-br' keys to 'pt' to match the frontend i18n language code
      const mapPtBrToPt = (obj: unknown): unknown => {
        if (Array.isArray(obj)) {
          return obj.map(mapPtBrToPt);
        } else if (obj !== null && typeof obj === 'object') {
          const newObj: Record<string, unknown> = {};
          const record = obj as Record<string, unknown>;
          for (const key in record) {
            if (key === 'pt-br' || key === 'pt-BR') {
              const mappedValue = mapPtBrToPt(record[key]);
              newObj['pt'] = mappedValue;
              newObj['pt-BR'] = mappedValue;
              newObj['pt-br'] = mappedValue;
            } else {
              newObj[key] = mapPtBrToPt(record[key]);
            }
          }
          return newObj;
        }
        return obj;
      };

      return mapPtBrToPt(rawData) as PublicPortfolio;
    },
    // The portfolio data is relatively static during a session, 
    // so we can set a high staleTime to prevent unnecessary re-fetching.
    staleTime: 5 * 60 * 1000, 
  });
};

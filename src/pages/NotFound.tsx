import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDocumentLang } from '@/hooks/useDocumentLang';

const NotFound = () => {
  const location = useLocation();
  const { t } = useTranslation();
  useDocumentLang();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="font-display mb-4 text-4xl font-bold text-foreground">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">{t('notFound.message')}</p>
        <a href="/" className="text-primary-text text-link-underline font-medium">
          {t('notFound.returnHome')}
        </a>
      </div>
    </main>
  );
};

export default NotFound;

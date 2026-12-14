import { renderToString } from 'react-dom/server';
import App from './App';
import {
  PAGE_MAP,
  buildCanonicalUrl,
  buildStructuredData,
  getAllStaticRoutes,
} from './config/routes';

export function renderPage(pathname: string): string {
  return renderToString(<App initialPathname={pathname} />);
}

export { PAGE_MAP, buildCanonicalUrl, buildStructuredData, getAllStaticRoutes };

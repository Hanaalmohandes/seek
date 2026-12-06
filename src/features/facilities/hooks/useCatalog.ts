import { useContext } from 'react';
import { CatalogContext } from '../contexts/CatalogContext';
export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be inside CatalogProvider');
  return value;
}

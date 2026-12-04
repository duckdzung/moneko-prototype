import { createRoot } from 'react-dom/client';
import { Catalog } from './Catalog';

const root = document.getElementById('catalog');
if (!root) throw new Error('Missing catalog root');
createRoot(root).render(<Catalog />);

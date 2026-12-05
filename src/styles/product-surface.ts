import surface0 from './ProductBase.module.css';
import surface1 from './TransactionSurface.module.css';
import surface2 from './DetailRecurringSurface.module.css';
import surface3 from './AccountSurface.module.css';
import surface4 from './CategorySurface.module.css';

// The old DOM hooks remain for regression selectors, but all product styles are owned by local module scopes.
export const productSurfaceClass=['mk',surface0.scope,surface1.scope,surface2.scope,surface3.scope,surface4.scope].join(' ');

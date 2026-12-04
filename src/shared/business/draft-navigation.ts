import { createContext, useContext, useLayoutEffect, useRef } from 'react';

export type DraftStatus = { dirty: boolean; busy: boolean };
export type ReadDraft = () => DraftStatus;
export type RegisterDraft = (token: symbol, read: ReadDraft) => () => void;
export const DraftNavigationContext = createContext<RegisterDraft | null>(null);

// Optional provider keeps standalone form/catalog rendering usable.
export function useDraftNavigation(read: ReadDraft) {
  const register = useContext(DraftNavigationContext);
  const token = useRef(Symbol('draft'));
  useLayoutEffect(() => {
    if (!register) return;
    return register(token.current, read);
  }, [register, read]);
}

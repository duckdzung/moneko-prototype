import { useCallback, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useBlocker, useBeforeUnload } from 'react-router';
import type { BlockerFunction } from 'react-router';
import { DraftNavigationContext } from '@/shared/business/draft-navigation';
import type { ReadDraft, RegisterDraft } from '@/shared/business/draft-navigation';
import { useLocale } from '@/shared/i18n/locale';
import { normalizePath } from './routes';
import { shellCopy } from './shell-copy';

export function NavigationGuard({ children }: { children: ReactNode }) {
  const discardDraft = shellCopy[useLocale()].discardDraft;
  const drafts = useRef(new Map<symbol, ReadDraft>());
  const register = useCallback<RegisterDraft>((token, read) => {
    drafts.current.set(token, read);
    return () => { if (drafts.current.get(token) === read) drafts.current.delete(token); };
  }, []);
  const status = useCallback(() => {
    const states = Array.from(drafts.current.values(), read => read());
    return { dirty: states.some(s => s.dirty), busy: states.some(s => s.busy) };
  }, []);
  const blocker = useBlocker(useCallback<BlockerFunction>(({currentLocation, nextLocation}) => {
    if (normalizePath(currentLocation.pathname) === normalizePath(nextLocation.pathname)) return false;
    const s = status();
    return s.dirty || s.busy;
  }, [status]));
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    const s = status();
    if (s.busy) { blocker.reset(); return; }
    if (!s.dirty || window.confirm(discardDraft)) blocker.proceed();
    else blocker.reset();
  }, [blocker, discardDraft, status]);
  useBeforeUnload(useCallback(event => {
    const s = status();
    if (s.dirty || s.busy) { event.preventDefault(); event.returnValue = ''; }
  }, [status]));
  return <DraftNavigationContext.Provider value={register}>{children}</DraftNavigationContext.Provider>;
}

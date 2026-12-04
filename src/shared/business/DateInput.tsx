import type { ComponentPropsWithRef } from 'react';
import { Input } from '../ui/Controls';

export function DateInput(props: Omit<ComponentPropsWithRef<'input'>, 'type'>) {
  return <Input {...props} type="date" />;
}

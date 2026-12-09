import { createContext } from 'react';

export const LayoutContext = createContext('Default');

export const rowSpacing = {
  Compact: 'py-2',
  Default: 'py-4',
  Comfortable: 'py-6',
};

export const stackSpacing = {
  Compact: 'gap-2',
  Default: 'gap-4',
  Comfortable: 'gap-6',
};

export const gridSpacing = {
  Compact: 'gap-4',
  Default: 'gap-6',
  Comfortable: 'gap-8',
};

/** React's JSX runtime with every DOM text in Korean (see vite.config.ts). */
import * as runtime from 'react/jsx-runtime';

import { translateProps } from './children.js';

type Jsx = typeof runtime.jsx;

export const Fragment = runtime.Fragment;
export const jsx: Jsx = (type, props, key) =>
  runtime.jsx(type, translateProps(type, props) as typeof props, key);
export const jsxs: Jsx = (type, props, key) =>
  runtime.jsxs(type, translateProps(type, props) as typeof props, key);

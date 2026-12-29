/** The same as jsx-runtime.ts for `vite dev`. */
import * as runtime from 'react/jsx-dev-runtime';

import { translateProps } from './children.js';

type JsxDev = (type: unknown, props: unknown, ...rest: unknown[]) => unknown;
const { jsxDEV: reactJsxDev } = runtime as unknown as { jsxDEV: JsxDev };

export const Fragment = runtime.Fragment;
export const jsxDEV: JsxDev = (type, props, ...rest) =>
  reactJsxDev(type, translateProps(type, props), ...rest);

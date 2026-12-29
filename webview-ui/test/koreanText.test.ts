import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { jsx, jsxs } from '../src/i18n-ko/jsx-runtime.js';
import { tr } from '../src/i18n-ko/translate.js';

describe('Korean text', () => {
  it('looks up whole texts and patterns, and leaves the rest alone', () => {
    expect(tr('Close')).toBe('닫기');
    expect(tr(' Close ')).toBe(' 닫기 ');
    expect(tr('Reading App.tsx')).toBe('App.tsx 읽는 중');
    expect(tr('Weekly · resets in 3d 11h')).toBe('주간 · 초기화까지 3일 11시간');
    expect(tr('2 furniture · 1 character · 3 pets')).toBe('가구 2개 · 캐릭터 1개 · 반려동물 3마리');
    expect(tr('3 pets')).toBe('반려동물 3마리');
    expect(tr('nothing knows this')).toBe('nothing knows this');
  });

  it('translates elements and attributes, keeping the elements inside', () => {
    const node = jsxs('p', {
      title: 'Close',
      children: ['in ', jsx('b', { children: 'x' }), ' (repo)'],
    });
    expect(renderToStaticMarkup(node)).toBe('<p title="닫기">위치: <b>x</b> (repo)</p>');
  });

  it('never touches what the user wrote', () => {
    const node = jsx('span', { translate: 'no', title: 'Close', children: 'Delete old logs' });
    expect(renderToStaticMarkup(createElement(Fragment, null, node))).toBe(
      '<span translate="no" title="Close">Delete old logs</span>',
    );
  });
});

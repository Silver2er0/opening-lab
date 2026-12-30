import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../src/components/ErrorBoundary';

const put = async (node: React.ReactNode) => {
  const box = document.body.appendChild(document.createElement('div')),
    root = createRoot(box);
  await act(async () => root.render(node));
  return { box, close: () => act(async () => root.unmount()) };
};
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
afterEach(() => vi.restoreAllMocks());

describe('screens', () => {
  it('shows what to do when a screen breaks', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new Error('test');
    };
    const { box } = await put(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(box.textContent).toContain('Your progress is safe');
  });
});

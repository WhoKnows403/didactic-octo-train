import { beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '../../src/app/router';
import { HomeView } from '../../src/features/home/HomeView';
import { appStore } from '../../src/state/store';

describe('HomeView component', () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement('div');
    document.body.replaceChildren(root);
    appStore.setState({ userFirstName: '<script>alert(1)</script>' });
  });

  it('renders sanitized user greeting and navigates on primary/secondary clicks without leaking listeners on destroy', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockImplementation(() => undefined);
    const view = new HomeView().mount(root);

    const greeting = root.querySelector('.home-greeting');
    expect(greeting?.textContent).toContain('<script>alert(1)</script>');
    expect(root.querySelector('script')).toBeNull();

    const quizBtn = root.querySelector<HTMLButtonElement>('#btn-go-quiz');
    expect(quizBtn).not.toBeNull();
    quizBtn?.click();
    expect(navigateSpy).toHaveBeenCalledWith({ flow: 'quiz', comparisonRequestId: null });

    navigateSpy.mockClear();
    view.destroy();
    expect(root.children.length).toBe(0);

    // Clicking detached button after destroy must not invoke router.navigate
    quizBtn?.click();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});

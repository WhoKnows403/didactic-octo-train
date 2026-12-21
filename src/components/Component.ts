export abstract class Component {
  readonly element: HTMLElement;
  private cleanups: Array<() => void> = [];
  private children: Component[] = [];
  private destroyed = false;

  constructor(tag: keyof HTMLElementTagNameMap = 'div', className?: string) {
    this.element = document.createElement(tag);
    if (className) {
      this.element.className = className;
    }
  }

  protected on(
    target: HTMLElement | Document | Window,
    event: keyof HTMLElementEventMap | (string & {}),
    handler: EventListener,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(event, handler, options);
    this.cleanups.push(() => {
      target.removeEventListener(event, handler, options);
    });
  }

  protected addCleanup(fn: () => void): void {
    this.cleanups.push(fn);
  }

  protected registerChild(child: Component): void {
    this.children.push(child);
  }

  protected createController(): AbortController {
    const controller = new AbortController();
    this.addCleanup(() => {
      controller.abort();
    });
    return controller;
  }

  mount(parent: HTMLElement): this {
    this.destroyed = false;
    this.render();
    parent.appendChild(this.element);
    return this;
  }

  protected abstract render(): void;

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;

    for (const child of this.children) {
      child.destroy();
    }
    this.children = [];

    for (let i = this.cleanups.length - 1; i >= 0; i -= 1) {
      this.cleanups[i]?.();
    }
    this.cleanups = [];

    this.element.remove();
  }
}

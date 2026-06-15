import { AfterViewInit, Directive, ElementRef, Input } from '@angular/core';

@Directive({
  selector: '[appScrollIntoViewOnOpen]',
  standalone: true,
})
export class ScrollIntoViewOnOpenDirective implements AfterViewInit {
  @Input('appScrollIntoViewOnOpen') enabled: boolean | string = true;

  constructor(private elementRef: ElementRef<HTMLElement>) {}

  ngAfterViewInit(): void {
    if (this.enabled === false || this.enabled === 'false') {
      return;
    }

    requestAnimationFrame(() => {
      const element = this.elementRef.nativeElement;
      const scrollContainer = this.findScrollContainer(element);
      const targetY = this.getTargetTop(element, scrollContainer);
      const focusTarget = this.getFocusTarget(element);

      this.scrollTo(scrollContainer, targetY);
      window.setTimeout(() => focusTarget.focus({ preventScroll: true }), 520);
    });
  }

  private getFocusTarget(element: HTMLElement): HTMLElement {
    const focusTarget =
      element.querySelector<HTMLElement>('[autofocus]') ??
      element.querySelector<HTMLElement>('h1, h2, h3') ??
      element.querySelector<HTMLElement>(
        'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ??
      element;

    if (
      (focusTarget === element || focusTarget.matches('h1, h2, h3')) &&
      !focusTarget.hasAttribute('tabindex')
    ) {
      focusTarget.setAttribute('tabindex', '-1');
    }

    return focusTarget;
  }

  private findScrollContainer(element: HTMLElement): HTMLElement | Window {
    let parent = element.parentElement;

    while (parent && parent !== document.body) {
      const style = window.getComputedStyle(parent);
      const canScroll =
        /(auto|scroll)/.test(`${style.overflowY}${style.overflow}`) &&
        parent.scrollHeight > parent.clientHeight + 1;

      if (canScroll) {
        return parent;
      }

      parent = parent.parentElement;
    }

    const layoutScrollContainer =
      document.querySelector<HTMLElement>('.app-content') ??
      document.querySelector<HTMLElement>('main');

    if (
      layoutScrollContainer &&
      layoutScrollContainer.scrollHeight > layoutScrollContainer.clientHeight + 1
    ) {
      return layoutScrollContainer;
    }

    return window;
  }

  private scrollTo(container: HTMLElement | Window, top: number): void {
    if (container instanceof Window) {
      container.scrollTo({ top, behavior: 'smooth' });
      return;
    }

    container.scrollTo({ top, behavior: 'smooth' });
  }

  private getTargetTop(element: HTMLElement, container: HTMLElement | Window): number {
    if (container instanceof Window) {
      return Math.max(0, element.getBoundingClientRect().top + window.scrollY - 16);
    }

    const elementTop = element.getBoundingClientRect().top;
    const containerTop = container.getBoundingClientRect().top;

    return Math.max(0, container.scrollTop + elementTop - containerTop - 16);
  }
}

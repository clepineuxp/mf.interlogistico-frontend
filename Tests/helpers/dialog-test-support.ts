// JSDOM does not implement showModal/close. Model only that native API boundary;
// top-layer rendering, focus containment and print layout are verified in Chrome.
export function installDialogTestSupport(): () => void {
  const prototype: HTMLDialogElement = HTMLDialogElement.prototype;
  const descriptors: Readonly<Record<string, PropertyDescriptor | undefined>> = {
    showModal: Object.getOwnPropertyDescriptor(prototype, 'showModal'),
    close: Object.getOwnPropertyDescriptor(prototype, 'close'),
  };
  Object.defineProperty(prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement): void {
      this.setAttribute('open', '');
      this.querySelector<HTMLButtonElement>('button')?.focus();
    },
  });
  Object.defineProperty(prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement): void {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    },
  });
  return (): void => {
    Object.entries(descriptors).forEach(
      ([name, descriptor]: [string, PropertyDescriptor | undefined]): void => {
        if (descriptor === undefined) {
          Reflect.deleteProperty(prototype, name);
        } else {
          Object.defineProperty(prototype, name, descriptor);
        }
      },
    );
  };
}

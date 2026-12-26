/// <reference types="vite/client" />

interface Window {
  shoreTheme?: (button: HTMLButtonElement, apply: () => void) => void;
}

declare namespace JSX {
  interface IntrinsicElements {
    'shore-lights': React.HTMLAttributes<HTMLElement>;
  }
}

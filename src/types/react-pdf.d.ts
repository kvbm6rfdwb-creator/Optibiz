declare module '@react-pdf/renderer' {
  import * as React from 'react';

  export const StyleSheet: {
    create: <T extends Record<string, object>>(styles: T) => T;
  };

  export const Font: {
    register: (config: { family: string; src: string }) => void;
  };

  export function renderToBuffer(element: React.ReactElement): Promise<Buffer>;
  export function renderToStream(element: React.ReactElement): NodeJS.ReadableStream;

  interface PDFProps { children?: React.ReactNode; style?: object }

  export const Document: React.FC<PDFProps & { title?: string; author?: string }>;
  export const Page: React.FC<PDFProps & { size?: string; orientation?: string; wrap?: boolean }>;
  export const View: React.FC<PDFProps & { wrap?: boolean; break?: boolean }>;
  export const Text: React.FC<PDFProps & { wrap?: boolean; break?: boolean }>;
  export const Image: React.FC<{ src: string; style?: object }>;
  export const Link: React.FC<PDFProps & { src: string }>;
}

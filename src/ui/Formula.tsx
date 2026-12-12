import katex from 'katex';
import 'katex/dist/katex.min.css';

/** Typeset LaTeX with KaTeX (offline). Long equations scroll inside their own box on narrow screens. */
export function Formula({ tex, label }: { tex: string; label?: string }) {
  const html = katex.renderToString(tex, { displayMode: true, throwOnError: false, output: 'htmlAndMathml' });
  return <div className="formula" role="math" aria-label={label || tex} dangerouslySetInnerHTML={{ __html: html }} />;
}

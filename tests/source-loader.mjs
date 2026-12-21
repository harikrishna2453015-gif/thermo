// Node 22.15+ test adapter for the app's extensionless TypeScript and JSX imports.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = new URL('../src/', import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith('.') && context.parentURL?.startsWith(root)) {
      for (const suffix of ['.ts', '.tsx']) {
        const url = new URL(name + suffix, context.parentURL);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root) || !/\.tsx?$/.test(url)) return next(url, context);
    const source = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
      fileName: fileURLToPath(url),
      compilerOptions: {
        module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText;
    return { format: 'module', shortCircuit: true, source };
  },
});

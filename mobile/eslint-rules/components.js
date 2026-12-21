// Component files: one exported component, plus small stateless helper
// components that only render markup.

const MAX_HELPER_LINES = 25;

const isComponentName = (name) => /^[A-Z]/.test(name);
const isHook = (callee) =>
  (callee.type === 'Identifier' && /^use[A-Z]/.test(callee.name)) ||
  (callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier' &&
    /^use[A-Z]/.test(callee.property.name));

function componentFunctions(program) {
  const found = [];
  for (const node of program.body) {
    const exported = node.type === 'ExportNamedDeclaration';
    const decl = exported ? node.declaration : node;
    if (!decl) continue;
    if (
      decl.type === 'FunctionDeclaration' &&
      decl.id &&
      isComponentName(decl.id.name)
    ) {
      found.push({ name: decl.id.name, fn: decl, exported });
    }
    if (decl.type === 'VariableDeclaration') {
      for (const v of decl.declarations) {
        const init = v.init;
        if (
          v.id.type === 'Identifier' &&
          isComponentName(v.id.name) &&
          init &&
          (init.type === 'ArrowFunctionExpression' ||
            init.type === 'FunctionExpression')
        ) {
          found.push({ name: v.id.name, fn: init, exported });
        }
      }
    }
  }
  return found;
}

function findHook(node) {
  let hit = null;
  const visit = (n) => {
    if (hit || !n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && isHook(n.callee)) {
      hit = n;
      return;
    }
    for (const key of Object.keys(n)) {
      if (key === 'parent') continue;
      const child = n[key];
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child.type === 'string') visit(child);
    }
  };
  visit(node.body);
  return hit;
}

const singleComponent = {
  meta: {
    type: 'suggestion',
    messages: {
      oneExport:
        'One exported component per file. Move {{name}} to its own file.',
      helperHooks:
        'Helper component {{name}} uses hooks. Helpers only render markup; move it to its own file.',
      helperTooLong:
        'Helper component {{name}} has {{lines}} lines (max {{max}}). Move it to its own file.',
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        const components = componentFunctions(program);
        const exported = components.filter((c) => c.exported);
        for (const c of exported.slice(1)) {
          context.report({
            node: c.fn,
            messageId: 'oneExport',
            data: { name: c.name },
          });
        }
        for (const c of components.filter((c) => !c.exported)) {
          const hook = findHook(c.fn);
          if (hook) {
            context.report({
              node: hook,
              messageId: 'helperHooks',
              data: { name: c.name },
            });
          }
          const lines = c.fn.loc.end.line - c.fn.loc.start.line + 1;
          if (lines > MAX_HELPER_LINES) {
            context.report({
              node: c.fn,
              messageId: 'helperTooLong',
              data: { name: c.name, lines, max: MAX_HELPER_LINES },
            });
          }
        }
      },
    };
  },
};

module.exports = { rules: { 'single-component': singleComponent } };

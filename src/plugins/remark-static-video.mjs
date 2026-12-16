import fs from 'node:fs';
import path from 'node:path';

// Preserve static/video URLs. Requiring these files as modules also emits a
// second copy in assets/medias in each locale. Leave other expressions alone.
export default function remarkStaticVideo({ staticRoot }) {
  function visit(node) {
    if (node.name === 'video' && ['mdxJsxTextElement', 'mdxJsxFlowElement'].includes(node.type)) {
      const src = node.attributes.find(a => a.name === 'src');
      const expr = src?.value;
      if (expr?.type === 'mdxJsxAttributeValueExpression') {
        const match = /^require\((['"])@site\/static\/(video\/[a-zA-Z0-9_./-]+\.(?:mp4|webm))\1\)\.default$/.exec(expr.value);
        if (match && !match[2].split('/').includes('..')) {
          const file = match[2];
          if (!fs.statSync(path.join(staticRoot, file), { throwIfNoEntry: false })?.isFile()) {
            throw new Error('Missing wiki video: ' + file);
          }
          node.name = 'WikiVideo';
          src.value = file;
        }
      }
    }
    node.children?.forEach(visit);
  }
  return visit;
}

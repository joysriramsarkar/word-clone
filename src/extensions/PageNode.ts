import { Node, mergeAttributes } from '@tiptap/core';

export const PageNode = Node.create({
  name: 'page',
  group: 'block',
  content: 'block+',
  isolating: true,

  parseHTML() {
    return [{ tag: 'div[data-type="page"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'page', class: 'a4-page' }),
      0,
    ];
  },
});

import { Fragment } from '@tiptap/pm/model';

// Measures each .a4-page DOM element and splits overflow content into a new page node.
// Call this from a requestAnimationFrame after every transaction.
export function paginateView(view: any, pageHeightPx: number) {
  const { state } = view;
  const { doc, schema } = state;
  const pageType = schema.nodes.page;
  if (!pageType) return;

  const positions: { pos: number; node: any }[] = [];
  doc.forEach((node: any, pos: number) => {
    if (node.type === pageType) positions.push({ pos, node });
  });

  // Process in reverse so earlier positions stay valid
  for (let i = positions.length - 1; i >= 0; i--) {
    const { pos, node } = positions[i];
    const dom = view.nodeDOM(pos) as HTMLElement | null;
    if (!dom) continue;
    // scrollHeight includes padding; subtract it to get content-only height
    const style = getComputedStyle(dom);
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    const contentScrollHeight = dom.scrollHeight - paddingTop - paddingBottom;
    if (contentScrollHeight <= pageHeightPx) continue;

    const children: any[] = [];
    node.forEach((child: any) => children.push(child));
    if (children.length <= 1) continue; // can't split a single child

    // Find split point: accumulate child heights until we exceed the limit
    let splitIndex = children.length;
    let accumulated = 0;
    for (let j = 0; j < dom.children.length; j++) {
      accumulated += (dom.children[j] as HTMLElement).offsetHeight;
      if (accumulated > pageHeightPx) {
        splitIndex = j === 0 ? 1 : j;
        break;
      }
    }

    if (splitIndex >= children.length) continue;

    const keepFrag = Fragment.fromArray(children.slice(0, splitIndex));
    const overflowFrag = Fragment.fromArray(children.slice(splitIndex));

    const keepPage = pageType.create(node.attrs, keepFrag);
    const newPage = pageType.create({}, overflowFrag);

    const tr = state.tr.replaceWith(pos, pos + node.nodeSize, Fragment.fromArray([keepPage, newPage]));
    view.dispatch(tr);
    return; // dispatch triggers another transaction → re-enter; handle one split at a time
  }
}

// 全屏查看的开关动效：dialog 自身即压暗层，靠 class 驱动 opacity / scale 过渡。
const EXIT = 280;

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** 以淡入方式打开 dialog。已打开时无操作。 */
export function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  dialog.classList.remove('is-leaving');
  dialog.showModal();
  // 双帧确保浏览器先落实 opacity:0 的初始态，过渡才会真正触发。
  requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('is-open')));
}

/** 以淡出方式关闭 dialog；重复调用无操作。 */
export function closeDialog(dialog) {
  if (!dialog || !dialog.open || dialog.classList.contains('is-leaving')) return;
  if (reduced()) { dialog.close(); return; }
  dialog.classList.add('is-leaving');
  dialog.classList.remove('is-open');
  setTimeout(() => {
    dialog.classList.remove('is-leaving');
    if (dialog.open) dialog.close();
  }, EXIT);
}

/** 接管 Esc 与点击遮罩关闭，让它们也走淡出。重复绑定安全。 */
export function bindDialogMotion(dialog) {
  if (!dialog || dialog.dataset.motionBound) return;
  dialog.dataset.motionBound = '1';
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog(dialog);
  });
}

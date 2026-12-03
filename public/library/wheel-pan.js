export function enableWheelPan(row, signal) {
  row.addEventListener('wheel', event => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const remaining = row.scrollWidth - row.clientWidth - row.scrollLeft;
    if (event.deltaY > 0 ? remaining < 1 : row.scrollLeft < 1) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
    row.scrollLeft += event.deltaY * unit;
  }, {passive: false, signal});
}

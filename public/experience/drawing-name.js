export function nameDrawing(root, signal, suggested, save) {
  const dialog = document.createElement('dialog');
  dialog.className = 'xp-drawing-name';
  dialog.setAttribute('aria-label', '存入素材柜');
  dialog.innerHTML = `<form>
    <label>作品名称<input type="text" required maxlength="100" autocomplete="off" autofocus></label>
    <p role="alert" hidden></p>
    <div><button type="button">取消</button><button type="submit">存入素材柜</button></div>
  </form>`;
  const input = dialog.querySelector('input');
  input.value = suggested;
  dialog.querySelector('[type=button]').onclick = () => dialog.close();
  dialog.onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.value = '';
      input.reportValidity();
      return;
    }
    try {
      save(name);
      dialog.close();
    } catch (error) {
      const warning = dialog.querySelector('[role=alert]');
      warning.textContent = error.message;
      warning.hidden = false;
    }
  };
  const remove = () => dialog.remove();
  signal.addEventListener('abort', remove, { once: true });
  dialog.onclose = () => {
    signal.removeEventListener('abort', remove);
    remove();
  };
  root.querySelector('.xp-app-shell').append(dialog);
  dialog.showModal();
  input.select();
}

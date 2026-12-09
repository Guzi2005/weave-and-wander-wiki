let pending;
export function loadChinaCatalog(){
  if (!pending) {
    pending = fetch('/library/ich/china-catalog.json').then(response => {
      if (!response.ok) throw new Error('中国非遗目录未能加载');
      return response.json();
    }).catch(error => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}

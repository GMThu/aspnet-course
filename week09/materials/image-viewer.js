(() => {
  const viewer = document.createElement('dialog');
  if (typeof viewer.showModal !== 'function') return;

  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-labelledby', 'image-viewer-description');

  const header = document.createElement('div');
  header.className = 'image-viewer-header';
  const description = document.createElement('div');
  description.id = 'image-viewer-description';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '關閉圖片';
  header.append(description, close);

  const enlarged = document.createElement('img');
  viewer.append(header, enlarged);
  document.body.append(viewer);

  let opener;
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (
      event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom
    ) {
      viewer.close();
    }
  });
  viewer.addEventListener('close', () => {
    enlarged.removeAttribute('src');
    opener?.focus();
    opener = undefined;
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link || viewer.open) return;

    const thumbnail = Array.from(document.images).find(image =>
      image !== enlarged && (image.currentSrc || image.src) === link.href
    );
    if (!thumbnail) return;

    event.preventDefault();
    opener = link;
    description.textContent = thumbnail.alt || '圖片放大預覽';
    enlarged.alt = thumbnail.alt;
    enlarged.src = link.href;
    viewer.showModal();
    close.focus();
  });
})();

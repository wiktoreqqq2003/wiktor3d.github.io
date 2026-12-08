const dialog = document.getElementById('imageDialog');
document.querySelectorAll('[data-zoom]').forEach(button => {
  button.addEventListener('click', () => {
    const image = dialog.querySelector('img');
    image.src = button.dataset.zoom;
    image.alt = button.querySelector('img').alt;
    dialog.showModal();
  });
});
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
const filters = document.querySelectorAll('[data-filter]');
const filterControls = document.querySelector('[data-filter-controls]');
if (filterControls) filterControls.hidden = false;
filters.forEach(button => {
  button.addEventListener('click', () => {
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    document.querySelectorAll('[data-group]').forEach(card => {
      card.hidden = button.dataset.filter !== 'all' && card.dataset.group !== button.dataset.filter;
    });
  });
});
document.getElementById('year').textContent = new Date().getFullYear();

for (const element of document.querySelectorAll('[data-tex]')) {
  katex.render(element.dataset.tex, element, {displayMode: element.dataset.display === 'true', throwOnError: false});
}

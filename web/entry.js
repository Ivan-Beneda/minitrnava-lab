// A scanned link never initialises the organiser's browser identity.
if (new URLSearchParams(location.search).get('vstup') === '1') {
  await import('./student.js');
} else {
  await import('./app.js');
}

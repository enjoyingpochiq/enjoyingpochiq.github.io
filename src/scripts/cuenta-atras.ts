// La cuenta atrás del bloque «Próximamente»: días, horas, minutos y segundos hasta su fecha. Sin JavaScript
// se queda la fecha escrita. Al llegar a cero dice «ya casi está», porque la parte nueva sale cuando se
// publica, no sola.
for (const caja of document.querySelectorAll<HTMLElement>('[data-cuenta-atras]')) {
  const objetivo = Date.parse(caja.dataset.cuentaAtras ?? '');
  const bloque = caja.parentElement;
  if (Number.isNaN(objetivo) || !bloque) continue;
  const [dias, horas, minutos, segundos] = ['dias', 'horas', 'minutos', 'segundos'].map((u) =>
    caja.querySelector<HTMLElement>(`[data-unidad="${u}"]`),
  );
  const dos = (n: number) => String(n).padStart(2, '0');
  let reloj = 0;
  const pintar = () => {
    const resto = Math.floor((objetivo - Date.now()) / 1000);
    if (resto <= 0) {
      window.clearInterval(reloj);
      caja.hidden = true;
      bloque.querySelector('[data-hasta-llegar]')?.setAttribute('hidden', '');
      bloque.querySelector('[data-al-llegar]')?.removeAttribute('hidden');
      return;
    }
    if (dias) dias.textContent = String(Math.floor(resto / 86400));
    if (horas) horas.textContent = dos(Math.floor((resto % 86400) / 3600));
    if (minutos) minutos.textContent = dos(Math.floor((resto % 3600) / 60));
    if (segundos) segundos.textContent = dos(resto % 60);
  };
  caja.hidden = false;
  pintar();
  reloj = window.setInterval(pintar, 1000);
}

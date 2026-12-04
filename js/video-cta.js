/* Motion CTA — used by the homepage. Autoplay when on-screen; poster only if reduced motion. */
(function () {
  var video = document.getElementById('castVideo');
  if (!video) return;
  if (document.documentElement.classList.contains('rm')) {
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
    return;
  }
  var inView = false;
  function wantPlay() { return inView && !document.hidden; }
  function playSafe() {
    if (!wantPlay()) return;
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  function pauseSafe() { try { video.pause(); } catch (e) {} }
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      if (wantPlay()) playSafe(); else pauseSafe();
    });
  }, { threshold: [0, 0.25, 0.35, 0.5, 0.75] });
  io.observe(video);
  document.addEventListener('visibilitychange', function () {
    if (wantPlay()) playSafe(); else pauseSafe();
  });
})();

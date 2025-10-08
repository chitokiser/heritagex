// src/include.js — 공통 네비 & 인포바 주입기
;(function () {
  async function inject() {
    try {
      // 1) 현재 문서에 nav/infobar 상태 파악
      let nav = document.querySelector('nav.navbar');
      let bar = document.querySelector('.metrics-bar');

      // 2) index.html에서 원본 가져오기
      const res = await fetch('index.html', { cache: 'no-store' });
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const srcNav = doc.querySelector('nav.navbar');
      const srcBar = doc.querySelector('.metrics-bar');

      // 안전장치
      if (!srcNav || !srcBar) {
        console.warn('[include] index.html에서 nav/metrics-bar를 찾지 못했습니다.');
        return;
      }

      // 3) 현재 페이지에 nav가 없으면: nav + metrics-bar 둘 다 삽입
      if (!nav) {
        const navClone = srcNav.cloneNode(true);
        document.body.insertAdjacentElement('afterbegin', navClone);
        nav = navClone;

        if (!bar) {
          const barClone = srcBar.cloneNode(true);
          nav.insertAdjacentElement('afterend', barClone);
          bar = barClone;
        }
      }

      // 4) 현재 페이지에 nav만 있고 bar가 없으면: bar만 삽입 (nav 바로 아래)
      if (nav && !bar) {
        const barClone = srcBar.cloneNode(true);
        nav.insertAdjacentElement('afterend', barClone);
        bar = barClone;
      }

      // 5) 이미 둘 다 있으면: 순서 보정 (nav 바로 아래에 bar가 위치하도록)
      if (nav && bar && bar.previousElementSibling !== nav) {
        bar.remove();
        nav.insertAdjacentElement('afterend', bar);
      }

      // 6) 주입 완료 이벤트(원하면 topinfo.js가 이 이벤트를 듣고 즉시 갱신 가능)
      window.dispatchEvent(new Event('hx:infobar-ready'));
    } catch (e) {
      console.warn('[include] 주입 실패:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();

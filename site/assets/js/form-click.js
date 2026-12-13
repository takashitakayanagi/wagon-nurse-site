/*
 * サイト内の申込フォーム（forms.gle）と公式LINE（page.line.me）へのボタンが押されたことを送る。
 *
 * 背景:
 *   申込フォームは forms.gle という別ドメインなので、そこにピクセルは置けない。
 *   /form_*.html の転送ページには FormOpen を入れてあるが、サイト内のボタンは
 *   forms.gle へ直リンクしていて転送ページを通らない。そのため Meta からは
 *   「フォームへ向かった人」が見えていなかった（GA4 の form_click では6日で63人）。
 *
 *   Lead は撃たない。LPのLINEクリックが広告キャンペーンのコンバージョン
 *   イベントなので、ここで混ぜると最適化のシグナルが濁る。
 *
 * GA4 について:
 *   form_click・line_click は、GA4 の自動計測の click から GA4 側で作られている。
 *   そこには「ページのどのボタンが押されたか」が入らないため、moshi.html のように
 *   申込ボタンが3つあるページで、どれが効いているかが分からなかった。
 *   そこで、位置を入れた site_cta_click を別の名前で送る。
 *   form_click・line_click と同じ名前で送ると二重に数えられるので、名前は分けておく。
 *   人数は今までどおり form_click・line_click で数え、位置の内訳だけ site_cta_click で見る。
 *
 *   位置（cta_location）の決め方:
 *     1. リンクに data-cta-location があればその値
 *     2. 下に固定されたボタン（.sticky-cta）なら sticky
 *     3. フッターの中なら footer
 *     4. 見出し（h2）のある section の中なら、その見出しの文言
 *     5. どれでもなければ hero（ページの一番上、最初の見出しより前）
 *   cta_location・cta_domain は GA4 にカスタムディメンションとして登録済み。
 */
(function () {
  /* フォームIDとフォーム名。site/form_*.html の form_name と同じ値を使う。
     ここを変えると Meta 側で別イベントとして分かれるので、両方まとめて直すこと。 */
  var FORMS = {
    xJ6YhhBAiXSzEJD88: 'web_school',
    '7LSEeqduxJ3G8mfy9': 'venue_seminar',
    QWdwTxHozDBj5ThL8: 'moshi',
    oPNubnzVbGo7wk4z9: 'general_contact',
    ckU7QtrpbpYACsZB9: 'for_school',
    Smcgyt3BGEUqXcC59: 'recruitment'
  };

  function ctaLocation(a) {
    var named = a.getAttribute('data-cta-location');
    if (named) return named;
    if (a.closest('.sticky-cta')) return 'sticky';
    if (a.closest('footer')) return 'footer';
    var section = a.closest('section');
    while (section) {
      var h2 = section.querySelector('h2');
      if (h2) return h2.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
      section = section.parentElement && section.parentElement.closest('section');
    }
    return 'hero';
  }

  document.addEventListener(
    'click',
    function (e) {
      var el = e.target;
      if (!el || !el.closest) return;
      var a = el.closest('a[href*="forms.gle"], a[href*="page.line.me"], a[href*="line.me/R/"], a[href*="lin.ee"]');
      if (!a) return;

      var href = a.getAttribute('href') || '';
      var isForm = href.indexOf('forms.gle/') !== -1;
      var formName;
      if (isForm) {
        var id = (href.split('forms.gle/')[1] || '').split(/[?#\/]/)[0];
        formName = FORMS[id] || 'unknown';
      }

      /* リンクは target="_blank" で開くのでこのページは残る。
         転送ページと違い、送信を待つ必要がない。 */
      try {
        if (window.gtag) {
          window.gtag('event', 'site_cta_click', {
            cta_location: ctaLocation(a),
            cta_domain: isForm ? 'forms.gle' : 'line',
            form_name: formName || '(line)'
          });
        }
      } catch (err) {
        /* 計測が落ちても、リンクの動作は妨げない */
      }

      if (!isForm) return;
      try {
        if (window.fbq) {
          window.fbq('trackCustom', 'FormOpen', { form_name: formName });
        }
      } catch (err) {
        /* 計測が落ちても、リンクの動作は妨げない */
      }
    },
    true
  );
})();

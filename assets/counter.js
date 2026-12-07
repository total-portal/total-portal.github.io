/* ==========================================================================
   모아랩 MOA LAB — 관리자 전용 방문자 카운터 (?admin=키)
   --------------------------------------------------------------------------
   · 일반 주소: 대시보드를 만들지 않고(DOM에도 남지 않음), 브라우저 세션당
     하루 한 번만 누적·날짜별 카운트를 올립니다.
   · ?admin=키: 대시보드(오늘·누적·최근 7일·날짜 조회)만 만들고,
     그 접속은 집계에서 제외합니다.
   · 집계 서버가 죽어 있어도 사이트는 그대로 동작하고 콘솔 오류도 나지
     않습니다(전부 try/catch).
   ========================================================================== */
(function () {
  "use strict";

  var API = "https://abacus.jasoncameron.dev";
  var NS = "total-portal.github.io.portal";
  var ADMIN_HASH = "83dfc7639182ff1e0972a30f67d7c304a2c82f8bd1de7cc2006aabf9975df348";

  function kstDay() {
    return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  }
  function kstDayOffset(off) {
    return new Date(Date.now() + 9 * 36e5 - off * 864e5).toISOString().slice(0, 10);
  }
  function dayPath(day) {
    return "/day-" + day;
  }
  function nf(n) {
    return (typeof n === "number" && isFinite(n))
      ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
      : "—";
  }
  function hhmm() {
    var d = new Date(Date.now() + 9 * 36e5);
    return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2);
  }
  function dayLabel(day) {
    var p = String(day || "").split("-");
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return "";
    var wd = "일월화수목금토"[new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()];
    return p[1] + "." + p[2] + " (" + wd + ")";
  }

  function sha256(text) {
    try {
      if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) return Promise.resolve("");
      var buf = new TextEncoder().encode(text);
      return window.crypto.subtle.digest("SHA-256", buf).then(function (h) {
        return Array.prototype.map.call(new Uint8Array(h), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
      }).catch(function () { return ""; });
    } catch (e) { return Promise.resolve(""); }
  }

  /* 카운터 한 개 읽기 / 올리기. 실패는 모두 null로 조용히 돌려줍니다. */
  function call(path) {
    try {
      return fetch(API + path, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" })
        .then(function (r) {
          if (r.status === 404) return 0;          // 아직 만들어진 적 없는 카운터 = 0
          if (!r.ok) return null;
          return r.json().then(function (j) {
            return (j && typeof j.value === "number") ? j.value : null;
          }).catch(function () { return null; });
        })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  function skipVisit() {
    try {
      if (document.visibilityState === "prerender") return true;
      var ua = navigator.userAgent || "";
      if (/bot|crawler|spider|slurp|headless|phantom|python-requests|curl\/|wget/i.test(ua)) return true;
    } catch (e) {}
    return false;
  }

  /* 일반 방문 집계: 같은 탭(세션)에서는 하루 한 번만 올립니다. */
  function countVisit() {
    try {
      if (skipVisit()) return;
      var day = kstDay();
      var k = "moalab_hit_" + day;
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, "1");
      } catch (e) {}
      call("/hit/" + NS + "/total");
      call("/hit/" + NS + dayPath(day));
    } catch (e) {}
  }

  /* 관리자 대시보드 */
  function adminBox() {
    if (document.getElementById("mstat")) return;

    var box = document.createElement("aside");
    box.className = "mstat";
    box.id = "mstat";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "관리자 방문자 대시보드");
    box.innerHTML =
      '<div class="mstat-head">' +
        '<span class="mstat-seal" aria-hidden="true">' +
          '<svg viewBox="0 0 32 32" width="22" height="22"><rect width="32" height="32" rx="8" fill="currentColor"/>' +
          '<rect x="6.5" y="6.5" width="8" height="8" rx="2" fill="#f6f1e5"/>' +
          '<rect x="17.5" y="6.5" width="8" height="8" rx="2" fill="#d9bb7d"/>' +
          '<rect x="6.5" y="17.5" width="8" height="8" rx="2" fill="#f6f1e5"/>' +
          '<rect x="17.5" y="17.5" width="8" height="8" rx="2" fill="#f6f1e5" opacity=".55"/></svg>' +
        '</span>' +
        '<span class="mstat-title"><strong>방문자</strong><em>ADMIN · VISITORS</em></span>' +
        '<button type="button" class="mstat-fold" aria-label="대시보드 접기" aria-expanded="true" title="접기">–</button>' +
        '<button type="button" class="mstat-x" aria-label="대시보드 닫기" title="닫기">✕</button>' +
      '</div>' +
      '<div class="mstat-body">' +
        '<div class="mstat-cells">' +
          '<div class="mstat-cell is-today"><span class="k">오늘 <b class="mstat-daylbl"></b></span>' +
            '<span class="v"><b class="mstat-today">·</b><i>명</i></span></div>' +
          '<div class="mstat-cell"><span class="k">누적</span>' +
            '<span class="v"><b class="mstat-total">·</b><i>명</i></span></div>' +
        '</div>' +
        '<div class="mstat-bar">' +
          '<span class="mstat-note">방문자 집계 확인 중</span>' +
          '<button type="button" class="mstat-re" aria-label="새로고침" title="새로고침">' +
            '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M15.5 8.2A5.8 5.8 0 1 0 16 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
            '<path d="M16.4 4.2v4.3h-4.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="mstat-week-head"><span>최근 7일</span><span>오늘 포함</span></div>' +
        '<table class="mstat-week"><caption class="sr-only">최근 7일 날짜별 방문자 수</caption>' +
          '<thead><tr><th scope="col">날짜</th><th scope="col">방문자</th></tr></thead>' +
          '<tbody class="mstat-week-body"></tbody></table>' +
        '<div class="mstat-pick">' +
          '<label class="mstat-picklbl" for="mstatDate">날짜 조회</label>' +
          '<input type="date" class="mstat-date" id="mstatDate" aria-label="조회할 날짜" max="' + kstDay() + '">' +
          '<span class="mstat-pickres"><b>·</b><i>명</i></span>' +
        '</div>' +
        '<p class="mstat-foot">관리자 접속은 집계에서 제외됩니다</p>' +
      '</div>';

    document.body.appendChild(box);

    var elDayLbl = box.querySelector(".mstat-daylbl");
    var elToday = box.querySelector(".mstat-today");
    var elTotal = box.querySelector(".mstat-total");
    var elNote = box.querySelector(".mstat-note");
    var elRe = box.querySelector(".mstat-re");
    var elWeek = box.querySelector(".mstat-week-body");
    var elDate = box.querySelector(".mstat-date");
    var elPickN = box.querySelector(".mstat-pickres b");
    var busy = false;
    var cache = {}, pickSeq = 0, weekSeq = 0;

    function getDay(day, force) {
      var c = cache[day];
      if (!force && c && (Date.now() - c.t < 30000)) return Promise.resolve(c.v);
      return call("/get/" + NS + dayPath(day)).then(function (v) {
        cache[day] = { v: v, t: Date.now() };
        return v;
      });
    }

    /* 날짜 직접 조회 — 기록 없는 날짜는 0(abacus 404)으로 표시 */
    function loadPick(force) {
      var day = String(elDate.value || ""), seq = ++pickSeq;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        elPickN.textContent = "—";
        return Promise.resolve();
      }
      elPickN.textContent = "·";
      return getDay(day, force).then(function (v) {
        if (seq !== pickSeq) return;
        elPickN.textContent = nf(v);
      });
    }

    /* 최근 7일(오늘 포함) — todayVal을 받으면 오늘 값은 다시 부르지 않음 */
    function loadWeek(force, todayVal) {
      var today = kstDay(), days = [], i;
      for (i = 6; i >= 0; i--) days.push(kstDayOffset(i));
      var seq = ++weekSeq;
      elWeek.innerHTML = days.map(function (d) {
        return '<tr' + (d === today ? ' class="now"' : '') + ' data-day="' + d + '">' +
          '<th scope="row">' + dayLabel(d) + (d === today ? '<span class="mstat-todaytag">오늘</span>' : "") + '</th>' +
          '<td><span class="mstat-track"><i style="width:0"></i></span><b class="n">·</b></td></tr>';
      }).join("");
      var jobs = days.map(function (d, idx) {
        if (idx === days.length - 1 && typeof todayVal === "number") return Promise.resolve(todayVal);
        return getDay(d, force);
      });
      return Promise.all(jobs).then(function (vals) {
        if (seq !== weekSeq) return;
        var max = 1;
        vals.forEach(function (v) { if (typeof v === "number" && v > max) max = v; });
        days.forEach(function (d, idx) {
          var row = elWeek.querySelector('tr[data-day="' + d + '"]');
          if (!row) return;
          var v = vals[idx], ok = (typeof v === "number");
          row.querySelector(".n").textContent = ok ? nf(v) : "—";
          row.querySelector(".mstat-track i").style.width = (ok ? Math.round(v / max * 100) : 0) + "%";
          if (!ok) row.classList.add("nil");
        });
      });
    }

    function refresh(force) {
      if (busy) return;
      busy = true;
      var day = kstDay();
      elDayLbl.textContent = "(" + day.slice(5).replace("-", ".") + ")";
      elRe.classList.add("on");
      Promise.all([getDay(day, true), call("/get/" + NS + "/total")]).then(function (v) {
        elToday.textContent = nf(v[0]);
        elTotal.textContent = nf(v[1]);
        elNote.textContent = (v[0] === null || v[1] === null)
          ? "집계 서버 응답 없음 · " + hhmm() + " 기준"
          : "방금 " + hhmm() + " 갱신";
        elRe.classList.remove("on");
        busy = false;
        loadWeek(force, v[0]);
        loadPick(force);
      }).catch(function () {
        elToday.textContent = "—";
        elTotal.textContent = "—";
        elNote.textContent = "집계 서버 응답 없음 · " + hhmm() + " 기준";
        elRe.classList.remove("on");
        busy = false;
      });
    }

    elRe.addEventListener("click", function (e) { e.preventDefault(); refresh(true); });
    box.querySelector(".mstat-x").addEventListener("click", function (e) { e.preventDefault(); box.remove(); });
    box.querySelector(".mstat-fold").addEventListener("click", function (e) {
      e.preventDefault();
      var folded = box.classList.toggle("is-fold");
      this.setAttribute("aria-expanded", folded ? "false" : "true");
      this.setAttribute("aria-label", folded ? "대시보드 펼치기" : "대시보드 접기");
      this.textContent = folded ? "+" : "–";
    });

    function onDateChange() { loadPick(false); }
    elDate.addEventListener("change", onDateChange);
    elDate.addEventListener("input", onDateChange);
    elDate.value = kstDay();

    refresh();

    try {
      setInterval(function () {
        if (document.visibilityState !== "hidden" && document.getElementById("mstat")) refresh();
      }, 60000);
    } catch (e) {}
  }

  var asked = "";
  try {
    asked = new URLSearchParams(location.search).get("admin") || "";
  } catch (e) { asked = ""; }

  if (asked) {
    sha256(asked).then(function (h) {
      if (h && h === ADMIN_HASH) adminBox();
      else countVisit();
    }).catch(function () { countVisit(); });
  } else {
    countVisit();
  }
})();

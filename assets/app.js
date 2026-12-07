/* ==========================================================================
   모아랩 MOA LAB — 화면 렌더링
   data/services.js 의 목록을 읽어 카드와 목차를 그립니다.
   ========================================================================== */
(function () {
  "use strict";

  var data = window.MOA_SERVICES || { brand: {}, services: [] };
  var services = Array.isArray(data.services) ? data.services : [];

  var grid = document.getElementById("serviceGrid");
  var indexList = document.getElementById("heroIndex");
  var indexFoot = document.getElementById("indexFoot");
  var countEl = document.getElementById("serviceCount");
  var navCount = document.getElementById("navCount");
  var yearEl = document.getElementById("year");

  var emblems = {
    saju: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 4.5v11M10 7v8.5M14 4.5v11M19 7v8.5"/><path d="M3.5 19.5h17" opacity=".45"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C9.8 4.9 6.9 4.6 4 5.4v12.2c2.9-.8 5.8-.5 8 1.1 2.2-1.6 5.1-1.9 8-1.1V5.4c-2.9-.8-5.8-.5-8 1.1z"/><path d="M12 6.5v12.2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l1.9 5.2 5.2 1.9-5.2 1.9L12 17.7l-1.9-5.2L5 10.6l5.1-1.9z"/><path d="M18.5 16.5v4M16.5 18.5h4" opacity=".55"/></svg>'
  };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function labelOf(service) {
    if (service.status === "soon") return "준비 중";
    return "운영 중";
  }

  function urlLabelOf(service) {
    if (service.urlLabel) return service.urlLabel;
    try {
      var u = new URL(service.url);
      return (u.host + u.pathname).replace(/\/$/, "");
    } catch (e) {
      return service.url || "";
    }
  }

  var liveCount = 0;
  var soonCount = 0;

  services.forEach(function (service, i) {
    var no = pad(i + 1);
    var isSoon = service.status === "soon";
    if (isSoon) soonCount += 1;
    else liveCount += 1;

    /* ---- 목차 (첫 화면에서 바로 이동) ---- */
    if (indexList) {
      var li = document.createElement("li");
      if (isSoon) li.className = "is-soon";
      var row =
        '<span class="index-no">' + no + "</span>" +
        '<span class="index-name">' + esc(service.title) + "</span>" +
        '<span class="index-meta">' + esc(isSoon ? "준비 중" : service.category.split(" · ")[0]) + "</span>";
      if (isSoon) {
        var soonRow = document.createElement("div");
        soonRow.className = "index-soon";
        soonRow.innerHTML = row;
        li.appendChild(soonRow);
      } else {
        var rowLink = document.createElement("a");
        rowLink.href = service.url;
        rowLink.target = "_blank";
        rowLink.rel = "noopener noreferrer";
        rowLink.innerHTML = row +
          '<svg class="index-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5L8.5 3.5M4.2 3.5h4.3v4.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        li.appendChild(rowLink);
      }
      indexList.appendChild(li);
    }

    if (!grid) return;

    /* ---- 카드 ---- */
    if (isSoon) {
      var soon = document.createElement("article");
      soon.className = "service-card is-soon";
      soon.innerHTML =
        '<span class="soon-no" aria-hidden="true">' + no + "</span>" +
        '<div class="soon-body">' +
          '<div class="soon-title-row">' +
            '<span class="card-cat">' + esc(service.category || "NEXT SLOT") + "</span>" +
            '<span class="chip chip-soon">' + esc(labelOf(service)) + "</span>" +
          "</div>" +
          "<h3>" + esc(service.title) + "</h3>" +
          "<p>" + esc(service.summary) + "</p>" +
        "</div>" +
        '<span class="soon-plus" aria-hidden="true">+</span>';
      grid.appendChild(soon);
      return;
    }

    var card = document.createElement("a");
    card.className = "service-card";
    card.href = service.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.setAttribute("data-accent", service.accent || "gold");

    var features = (service.features || []).map(function (f) {
      return "<li>" + esc(f) + "</li>";
    }).join("");

    card.innerHTML =
      '<div class="card-head">' +
        '<span class="card-no" aria-hidden="true">' + no + "</span>" +
        '<span class="chip">' + esc(labelOf(service)) + "</span>" +
        '<span class="card-seal" aria-hidden="true">' + (emblems[service.emblem] || emblems.spark) + "</span>" +
      "</div>" +
      '<p class="card-cat">' + esc(service.category) + "</p>" +
      '<h3 class="card-title">' + esc(service.title) +
        (service.en ? '<span class="card-en">' + esc(service.en) + "</span>" : "") +
      "</h3>" +
      '<p class="card-sub">' + esc(service.tagline) + "</p>" +
      '<p class="card-desc">' + esc(service.summary) + "</p>" +
      (features ? '<ul class="card-feats">' + features + "</ul>" : "") +
      '<div class="card-foot">' +
        '<span class="card-url">' + esc(urlLabelOf(service)) + "</span>" +
        '<span class="card-go">바로가기' +
          '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        "</span>" +
      "</div>";

    grid.appendChild(card);
  });

  /* ---- 숫자 · 문구 ---- */
  if (countEl) {
    countEl.textContent = soonCount
      ? liveCount + "개 운영 중 · " + soonCount + "개 준비 중"
      : liveCount + "개 운영 중";
  }
  if (navCount) navCount.textContent = String(liveCount);
  if (indexFoot) {
    indexFoot.textContent = soonCount
      ? "지금 " + liveCount + "개 운영 중 · " + soonCount + "개 준비 중"
      : "지금 " + liveCount + "개 운영 중";
  }
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();

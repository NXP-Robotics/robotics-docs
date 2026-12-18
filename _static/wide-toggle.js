/*
 * wide-toggle.js - "full width" button for the Furo page header.
 *
 * Copyright 2026 NXP
 * SPDX-License-Identifier: Apache-2.0
 *
 * Adds a button next to the light/dark theme toggle that switches the page
 * between the default centered layout and a wide layout where the article
 * fills all horizontal space between the navigation sidebar and the
 * on-page table of contents. The choice is remembered in localStorage.
 * The default (no stored choice) is the normal, centered layout.
 */
(function () {
  "use strict";

  var KEY = "robotics-docs-wide";
  var CLS = "wide-content";
  var root = document.documentElement;

  function stored() {
    try {
      return window.localStorage.getItem(KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function store(on) {
    try {
      window.localStorage.setItem(KEY, on ? "1" : "0");
    } catch (e) {
      /* storage unavailable: the choice lasts for this page only */
    }
  }

  /* Apply as early as possible (script is loaded in <head>) to avoid a
   * visible jump from the narrow to the wide layout. */
  if (stored()) {
    root.classList.add(CLS);
  }

  var SVG_NS = "http://www.w3.org/2000/svg";

  function icon(cls, paths) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", cls);
    paths.forEach(function (d) {
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  function label(on) {
    return on ? "Restore default page width" : "Expand content to full width";
  }

  function makeButton() {
    var wrap = document.createElement("div");
    wrap.className = "wide-toggle-container";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wide-toggle";
    /* Arrows pointing outwards: expand. Arrows pointing inwards: restore. */
    btn.appendChild(icon("wide-icon-expand", [
      "M3 12h7", "M14 12h7", "M6 9l-3 3 3 3", "M18 9l3 3-3 3", "M3 5v14", "M21 5v14"
    ]));
    btn.appendChild(icon("wide-icon-collapse", [
      "M3 12h6", "M15 12h6", "M6 9l3 3-3 3", "M18 9l-3 3 3 3", "M12 5v14"
    ]));
    wrap.appendChild(btn);
    return { wrap: wrap, btn: btn };
  }

  function sync(btns) {
    var on = root.classList.contains(CLS);
    btns.forEach(function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", label(on));
      b.title = label(on);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btns = [];
    var container = document.querySelector(".content-icon-container");
    if (!container) {
      return;
    }
    var b = makeButton();
    var theme = container.querySelector(".theme-toggle-container");
    container.insertBefore(b.wrap, theme || null);
    btns.push(b.btn);

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var on = !root.classList.contains(CLS);
        root.classList.toggle(CLS, on);
        store(on);
        sync(btns);
      });
    });
    sync(btns);
  });
})();

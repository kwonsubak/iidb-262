// W11-3 세 가지 글자 크기 시스템 그래프
// 그래프를 그리기 위한 JS입니다. 글자 크기 '공식'이 핵심이니 1번 섹션을 읽어 보세요.

// ---------- 1. 세 방식의 공식 ----------
const POINTS = {
  mobile: { width: 375, base: 16, ratio: 1.2 },
  tablet: { width: 768, base: 17, ratio: 1.25 },
  desktop: { width: 1440, base: 18, ratio: 1.333 },
};

// 글자 크기 = 기준 크기 × 배수 ^ 단계
const sizeAt = (point, step) => point.base * point.ratio ** step;

// 두 점 (x1, y1) → (x2, y2) 사이를 직선으로 잇고, 양 끝에서 멈춘다 (= CSS clamp)
function lerpClamp(width, p1, p2, step) {
  const y1 = sizeAt(p1, step);
  const y2 = sizeAt(p2, step);
  const slope = (y2 - y1) / (p2.width - p1.width); // 기울기
  const intercept = y1 - slope * p1.width; // 절편
  const value = intercept + slope * width; // 직선 위의 값
  return Math.min(Math.max(value, Math.min(y1, y2)), Math.max(y1, y2));
}

const systems = {
  // 계단식: 구간에 따라 값을 통째로 바꾼다
  stepped(width, step) {
    if (width >= POINTS.desktop.width) return sizeAt(POINTS.desktop, step);
    if (width >= POINTS.tablet.width) return sizeAt(POINTS.tablet, step);
    return sizeAt(POINTS.mobile, step);
  },
  // 플루이드 (단일 구간): 375 → 1440 직선 하나
  fluid(width, step) {
    return lerpClamp(width, POINTS.mobile, POINTS.desktop, step);
  },
  // 플루이드 (구간별): 375 → 768, 768 → 1440 직선 두 개
  piecewise(width, step) {
    return width < POINTS.tablet.width
      ? lerpClamp(width, POINTS.mobile, POINTS.tablet, step)
      : lerpClamp(width, POINTS.tablet, POINTS.desktop, step);
  },
};

// ---------- 2. 그래프 그리기 ----------
const svg = document.querySelector(".chart__svg");
const NS = "http://www.w3.org/2000/svg";
const BOX = { left: 50, right: 780, top: 20, bottom: 360 };
const X_MIN = 320;
const X_MAX = 1600;

function el(name, attrs, text) {
  const node = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  svg.appendChild(node);
  return node;
}

const xScale = (w) =>
  BOX.left + ((w - X_MIN) / (X_MAX - X_MIN)) * (BOX.right - BOX.left);

let yMax = 80;
const yScale = (px) => BOX.bottom - (px / yMax) * (BOX.bottom - BOX.top);

function draw(step, scrubWidth) {
  svg.replaceChildren();

  // 세로축 범위: 선택한 단계의 최댓값보다 조금 여유 있게
  const top = sizeAt(POINTS.desktop, step) * 1.15;
  const tick = top > 40 ? 10 : 2;
  yMax = Math.ceil(top / tick) * tick;

  // 가로 격자 + 세로축 눈금
  for (let px = 0; px <= yMax; px += tick) {
    el("line", {
      class: "grid-line",
      x1: BOX.left,
      x2: BOX.right,
      y1: yScale(px),
      y2: yScale(px),
    });
    el(
      "text",
      { x: BOX.left - 8, y: yScale(px) + 4, "text-anchor": "end" },
      `${px}`,
    );
  }

  // 브레이크포인트 점선
  Object.values(POINTS).forEach((p) => {
    el("line", {
      class: "bp-line",
      x1: xScale(p.width),
      x2: xScale(p.width),
      y1: BOX.top,
      y2: BOX.bottom,
    });
    el(
      "text",
      { x: xScale(p.width), y: BOX.bottom + 20, "text-anchor": "middle" },
      `${p.width}px`,
    );
  });

  // 세 방식의 선
  Object.entries(systems).forEach(([name, fn]) => {
    const points = [];
    for (let w = X_MIN; w <= X_MAX; w += 1) {
      points.push(`${xScale(w).toFixed(1)},${yScale(fn(w, step)).toFixed(1)}`);
    }
    el("polyline", {
      class: `series series--${name}`,
      points: points.join(" "),
    });
  });

  // 현재 너비 표시선
  el("line", {
    class: "marker",
    x1: xScale(scrubWidth),
    x2: xScale(scrubWidth),
    y1: BOX.top,
    y2: BOX.bottom,
  });
  el(
    "text",
    { x: xScale(scrubWidth), y: BOX.top - 6, "text-anchor": "middle" },
    `${scrubWidth}px`,
  );
}

// ---------- 3. 조작 ----------
const scrub = document.querySelector(".scrub__input");
const scrubValue = document.querySelector(".scrub__value");

function update() {
  const step = Number(
    document.querySelector('input[name="step"]:checked').value,
  );
  const width = Number(scrub.value);
  scrubValue.textContent = `${width}px`;
  draw(step, width);

  Object.entries(systems).forEach(([name, fn]) => {
    const item = document.querySelector(`.compare__item--${name}`);
    const px = fn(width, step);
    item.querySelector(".compare__px").textContent = `${px.toFixed(1)}px`;
    item.querySelector(".compare__sample").style.fontSize = `${px}px`;
  });
}

// 처음에는 실제 미리보기 창 너비에서 시작
scrub.value = Math.min(Math.max(window.innerWidth, X_MIN), X_MAX);
scrub.addEventListener("input", update);
document
  .querySelectorAll('input[name="step"]')
  .forEach((r) => r.addEventListener("change", update));
update();

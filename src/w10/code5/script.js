// W11-5 APCA vs WCAG 2 대비 비교
// 1) OKLCH → sRGB 변환  2) WCAG 2 대비율  3) APCA Lc  4) 화면 갱신

// ---------- 1. OKLCH → sRGB ----------
// OKLCH(L, C, H) → OKLab(L, a, b) → 선형 sRGB → 감마 적용 sRGB(0~1)
function oklchToLinearRgb(l, c, h) {
  const L = l / 100;
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);

  const l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const inGamut = (rgb) => rgb.every((v) => v >= -0.0001 && v <= 1.0001);
const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
const encode = (v) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;

// ---------- 2. WCAG 2 대비율 ----------
// 상대 휘도 = 0.2126 R + 0.7152 G + 0.0722 B (선형 RGB)
// 대비율 = (밝은 쪽 + 0.05) / (어두운 쪽 + 0.05)
function wcagRatio(textLin, bgLin) {
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const a = lum(textLin);
  const b = lum(bgLin);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// ---------- 3. APCA Lc (APCA-W3 0.0.98G-4g 상수) ----------
function apcaY([r, g, b]) {
  // APCA는 감마가 적용된 sRGB 값에 단순 2.4 제곱을 사용
  return 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
}

function apcaLc(textRgb, bgRgb) {
  const blkThrs = 0.022;
  const blkClmp = 1.414;
  const soft = (y) => (y > blkThrs ? y : y + (blkThrs - y) ** blkClmp);

  const yTxt = soft(apcaY(textRgb));
  const yBg = soft(apcaY(bgRgb));
  if (Math.abs(yBg - yTxt) < 0.0005) return 0;

  let sapc;
  if (yBg > yTxt) {
    // 밝은 배경 + 어두운 글자 (양수)
    sapc = (yBg ** 0.56 - yTxt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  // 어두운 배경 + 밝은 글자 (음수)
  sapc = (yBg ** 0.65 - yTxt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
}

function apcaVerdict(lc) {
  const v = Math.abs(lc);
  if (v >= 90) return "본문 텍스트 권장 수준";
  if (v >= 75) return "본문 텍스트 최소 수준";
  if (v >= 60) return "본문 외 콘텐츠 텍스트 (조금 큰 글자)";
  if (v >= 45) return "큰 제목, 헤드라인만";
  if (v >= 30) return "비텍스트 요소, 비활성 텍스트만";
  if (v >= 15) return "장식용 구분선 정도";
  return "거의 보이지 않음";
}

function wcagVerdict(ratio) {
  if (ratio >= 7) return "AAA 통과 (본문 7:1 이상)";
  if (ratio >= 4.5) return "AA 통과 (본문 4.5:1 이상)";
  if (ratio >= 3) return "큰 글자·UI 요소만 AA 통과 (3:1 이상)";
  return "통과 못함";
}

// ---------- 4. 화면 갱신 ----------
const root = document.documentElement;
const inputs = document.querySelectorAll("input[data-target]");

function readColor(target) {
  const get = (ch) =>
    Number(
      document.querySelector(`input[data-target="${target}"][data-ch="${ch}"]`)
        .value,
    );
  return { l: get("l"), c: get("c"), h: get("h") };
}

const css = ({ l, c, h }) => `oklch(${l}% ${c.toFixed(2)} ${h})`;

function update() {
  const text = readColor("text");
  const bg = readColor("bg");

  root.style.setProperty("--text", css(text));
  root.style.setProperty("--bg", css(bg));
  document.querySelector(".color__value--text").textContent = css(text);
  document.querySelector(".color__value--bg").textContent = css(bg);

  const textLinRaw = oklchToLinearRgb(text.l, text.c, text.h);
  const bgLinRaw = oklchToLinearRgb(bg.l, bg.c, bg.h);
  document.querySelector(".gamut-warning").hidden =
    inGamut(textLinRaw) && inGamut(bgLinRaw);

  const textLin = textLinRaw.map(clamp01);
  const bgLin = bgLinRaw.map(clamp01);

  const lc = apcaLc(textLin.map(encode), bgLin.map(encode));
  const ratio = wcagRatio(textLin, bgLin);

  document.querySelector(".result__value--apca").textContent =
    `Lc ${lc.toFixed(1)}`;
  document.querySelector(".result__verdict--apca").textContent =
    apcaVerdict(lc);
  document.querySelector(".result__value--wcag").textContent =
    `${ratio.toFixed(2)} : 1`;
  document.querySelector(".result__verdict--wcag").textContent =
    wcagVerdict(ratio);
}

function setColor(target, values) {
  const [l, c, h] = values.split(" ").map(Number);
  const set = (ch, v) =>
    (document.querySelector(
      `input[data-target="${target}"][data-ch="${ch}"]`,
    ).value = v);
  set("l", l);
  set("c", c);
  set("h", h);
}

document.querySelectorAll(".preset").forEach((btn) => {
  btn.addEventListener("click", () => {
    setColor("text", btn.dataset.text);
    setColor("bg", btn.dataset.bg);
    update();
  });
});

inputs.forEach((input) => input.addEventListener("input", update));
update();
